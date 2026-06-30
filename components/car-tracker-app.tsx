"use client";

import { useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import type {
  BankCarStatus,
  BankFinanceRecord,
  DealerPurchaseRecord,
  DealerStatus,
  InventoryCarStatus,
  InventoryRecord,
  PaymentType,
} from "@/lib/types";

type ModuleKey = "module1" | "module2" | "module3";

const dealerStatuses: DealerStatus[] = [
  "Booked",
  "Payment Pending",
  "Received",
  "Cancelled",
];
const inventoryStatuses: InventoryCarStatus[] = ["In Stock", "Booked by Client"];
const paymentTypes: PaymentType[] = ["Cash", "Bank Finance"];
const bankStatuses: BankCarStatus[] = ["In Process", "Approved", "Canceled"];

const statusClassMap: Record<string, string> = {
  Booked: "badge badge-blue",
  "Payment Pending": "badge badge-amber",
  Received: "badge badge-green",
  Cancelled: "badge badge-red",
  "In Stock": "badge badge-green",
  "Booked by Client": "badge badge-blue",
  Cash: "badge badge-slate",
  "Bank Finance": "badge badge-purple",
  "In Process": "badge badge-amber",
  Approved: "badge badge-green",
  Canceled: "badge badge-red",
};

const missingSupabaseMessage =
  "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.";

interface DealerFormState {
  dealer_name: string;
  car_make: string;
  model: string;
  chassis_no: string;
  color: string;
  booking_date: string;
  promised_delivery_date: string;
  status: DealerStatus;
  payment_given: string;
  total_price: string;
}

interface InventoryFormState {
  car_make: string;
  model: string;
  color: string;
  chassis_no: string;
  car_status: InventoryCarStatus;
  client_name: string;
  broker_name: string;
  payment_type: PaymentType;
  bank_name: string;
  banker_name: string;
  client_booking_date: string;
  total_sale_price: string;
  amount_received_from_client: string;
  delivery_deadline: string;
  comments: string;
}

interface BankFormState {
  car_make: string;
  model: string;
  color: string;
  chassis_no: string;
  car_status: BankCarStatus;
  client_name: string;
  bank_name: string;
  banker_name: string;
  client_booking_date: string;
  total_sale_price: string;
  amount_received_from_client: string;
  delivery_deadline: string;
  comments: string;
}

const initialDealerForm: DealerFormState = {
  dealer_name: "",
  car_make: "",
  model: "",
  chassis_no: "",
  color: "",
  booking_date: "",
  promised_delivery_date: "",
  status: "Booked",
  payment_given: "0",
  total_price: "0",
};

const initialInventoryForm: InventoryFormState = {
  car_make: "",
  model: "",
  color: "",
  chassis_no: "",
  car_status: "In Stock",
  client_name: "",
  broker_name: "",
  payment_type: "Cash",
  bank_name: "",
  banker_name: "",
  client_booking_date: "",
  total_sale_price: "0",
  amount_received_from_client: "0",
  delivery_deadline: "",
  comments: "",
};

const initialBankForm: BankFormState = {
  car_make: "",
  model: "",
  color: "",
  chassis_no: "",
  car_status: "In Process",
  client_name: "",
  bank_name: "",
  banker_name: "",
  client_booking_date: "",
  total_sale_price: "0",
  amount_received_from_client: "0",
  delivery_deadline: "",
  comments: "",
};

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: number): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function displayDate(value: string | null): string {
  if (!value) return "—";
  return value;
}

export default function CarTrackerApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState(supabase ? "" : missingSupabaseMessage);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);

  const [activeModule, setActiveModule] = useState<ModuleKey>("module1");
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");

  const [module1, setModule1] = useState<DealerPurchaseRecord[]>([]);
  const [module2, setModule2] = useState<InventoryRecord[]>([]);
  const [module3, setModule3] = useState<BankFinanceRecord[]>([]);

  const [dealerFilterStatus, setDealerFilterStatus] = useState("");
  const [dealerFilterName, setDealerFilterName] = useState("");
  const [inventoryFilterStatus, setInventoryFilterStatus] = useState("");
  const [inventoryFilterPaymentType, setInventoryFilterPaymentType] = useState("");
  const [bankFilterName, setBankFilterName] = useState("");
  const [bankFilterStatus, setBankFilterStatus] = useState("");

  const [dealerForm, setDealerForm] = useState<DealerFormState>(initialDealerForm);
  const [inventoryForm, setInventoryForm] = useState<InventoryFormState>(initialInventoryForm);
  const [bankForm, setBankForm] = useState<BankFormState>(initialBankForm);

  const [editingDealerId, setEditingDealerId] = useState<string | null>(null);
  const [editingInventoryId, setEditingInventoryId] = useState<string | null>(null);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);

  const [inventoryReceiptFile, setInventoryReceiptFile] = useState<File | null>(null);
  const [bankDocumentFile, setBankDocumentFile] = useState<File | null>(null);

  useEffect(() => {
    if (!supabase) return;

    const boot = async () => {
      const { data, error } = await supabase!.auth.getSession();
      if (error) {
        setAuthError(error.message);
      }
      setSession(data.session ?? null);
      setAuthLoading(false);
    };
    boot();

    const {
      data: { subscription },
    } = supabase!.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) return;
    void refreshAllData();
  }, [session]);

  async function refreshAllData() {
    if (!supabase) {
      setDataError(missingSupabaseMessage);
      return;
    }
    setLoadingData(true);
    setDataError("");
    const [dealerRes, inventoryRes, bankRes] = await Promise.all([
      supabase!.from("dealer_purchases").select("*").order("created_at", { ascending: false }),
      supabase!.from("inventory_sales").select("*").order("created_at", { ascending: false }),
      supabase!.from("bank_finance_cases").select("*").order("created_at", { ascending: false }),
    ]);

    if (dealerRes.error || inventoryRes.error || bankRes.error) {
      setDataError(
        dealerRes.error?.message ??
          inventoryRes.error?.message ??
          bankRes.error?.message ??
          "Failed to load records.",
      );
    } else {
      setModule1((dealerRes.data as DealerPurchaseRecord[]) ?? []);
      setModule2((inventoryRes.data as InventoryRecord[]) ?? []);
      setModule3((bankRes.data as BankFinanceRecord[]) ?? []);
    }
    setLoadingData(false);
  }

  async function handleAuthSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    if (!supabase) {
      setAuthError(missingSupabaseMessage);
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setAuthError("Email and password are required.");
      return;
    }

    const response = isSignUp
      ? await supabase!.auth.signUp({ email: normalizedEmail, password })
      : await supabase!.auth.signInWithPassword({ email: normalizedEmail, password });

    if (response.error) {
      setAuthError(response.error.message);
      return;
    }
    setPassword("");
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase!.auth.signOut();
    setSession(null);
  }

  const filteredModule1 = useMemo(
    () =>
      module1.filter((record) => {
        const statusMatch = dealerFilterStatus ? record.status === dealerFilterStatus : true;
        const dealerMatch = dealerFilterName
          ? record.dealer_name.toLowerCase().includes(dealerFilterName.toLowerCase())
          : true;
        return statusMatch && dealerMatch;
      }),
    [module1, dealerFilterStatus, dealerFilterName],
  );

  const filteredModule2 = useMemo(
    () =>
      module2.filter((record) => {
        const statusMatch = inventoryFilterStatus
          ? record.car_status === inventoryFilterStatus
          : true;
        const paymentMatch = inventoryFilterPaymentType
          ? record.payment_type === inventoryFilterPaymentType
          : true;
        return statusMatch && paymentMatch;
      }),
    [module2, inventoryFilterStatus, inventoryFilterPaymentType],
  );

  const filteredModule3 = useMemo(
    () =>
      module3.filter((record) => {
        const bankMatch = bankFilterName
          ? record.bank_name.toLowerCase().includes(bankFilterName.toLowerCase())
          : true;
        const statusMatch = bankFilterStatus ? record.car_status === bankFilterStatus : true;
        return bankMatch && statusMatch;
      }),
    [module3, bankFilterName, bankFilterStatus],
  );

  const module2Summary = useMemo(
    () => ({
      inStock: module2.filter((record) => record.car_status === "In Stock").length,
      bookedByClient: module2.filter((record) => record.car_status === "Booked by Client").length,
      financeSales: module2.filter((record) => record.payment_type === "Bank Finance").length,
      cashSales: module2.filter((record) => record.payment_type === "Cash").length,
    }),
    [module2],
  );

  const module3Summary = useMemo(() => {
    const distinctBankNames = new Set(
      module3.map((record) => record.bank_name.trim()).filter((name) => Boolean(name)),
    ).size;
    const totalFinanceValue = module3.reduce((sum, record) => sum + (record.total_sale_price ?? 0), 0);
    return {
      inProcess: module3.filter((record) => record.car_status === "In Process").length,
      approved: module3.filter((record) => record.car_status === "Approved").length,
      distinctBankNames,
      totalFinanceValue,
    };
  }, [module3]);

  async function submitDealerForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const paymentGiven = toNumber(dealerForm.payment_given);
    const totalPrice = toNumber(dealerForm.total_price);
    const payload = {
      ...dealerForm,
      chassis_no: dealerForm.chassis_no.trim(),
      payment_given: paymentGiven,
      total_price: totalPrice,
      payment_left: totalPrice - paymentGiven,
    };

    if (editingDealerId) {
      const { error } = await supabase!.from("dealer_purchases").update(payload).eq("id", editingDealerId);
      if (error) {
        setDataError(error.message);
        return;
      }
    } else {
      const { error } = await supabase!.from("dealer_purchases").insert(payload);
      if (error) {
        setDataError(error.message);
        return;
      }
    }

    setDealerForm(initialDealerForm);
    setEditingDealerId(null);
    await refreshAllData();
  }

  async function submitInventoryForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const totalSalePrice = toNumber(inventoryForm.total_sale_price);
    const amountReceived = toNumber(inventoryForm.amount_received_from_client);
    let receiptPath: string | null = null;

    if (inventoryReceiptFile) {
      const extension = inventoryReceiptFile.name.split(".").pop() ?? "bin";
      const fileName = `${crypto.randomUUID()}.${extension}`;
      const { data, error } = await supabase!.storage
        .from("module2-receipts")
        .upload(fileName, inventoryReceiptFile, { upsert: false });
      if (error) {
        setDataError(error.message);
        return;
      }
      receiptPath = data.path;
    }

    const payload = {
      ...inventoryForm,
      chassis_no: inventoryForm.chassis_no.trim(),
      client_name: inventoryForm.client_name || null,
      broker_name: inventoryForm.broker_name || null,
      bank_name: inventoryForm.payment_type === "Bank Finance" ? inventoryForm.bank_name || null : null,
      banker_name:
        inventoryForm.payment_type === "Bank Finance" ? inventoryForm.banker_name || null : null,
      client_booking_date: inventoryForm.client_booking_date || null,
      total_sale_price: totalSalePrice,
      amount_received_from_client: amountReceived,
      balance_due: totalSalePrice - amountReceived,
      delivery_deadline: inventoryForm.delivery_deadline || null,
      comments: inventoryForm.comments || null,
      ...(receiptPath ? { receipt_path: receiptPath } : {}),
    };

    if (editingInventoryId) {
      const { error } = await supabase!.from("inventory_sales").update(payload).eq("id", editingInventoryId);
      if (error) {
        setDataError(error.message);
        return;
      }
    } else {
      const { error } = await supabase!.from("inventory_sales").insert(payload);
      if (error) {
        setDataError(error.message);
        return;
      }
    }

    setInventoryForm(initialInventoryForm);
    setInventoryReceiptFile(null);
    setEditingInventoryId(null);
    await refreshAllData();
  }

  async function submitBankForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const totalSalePrice = toNumber(bankForm.total_sale_price);
    const amountReceived = toNumber(bankForm.amount_received_from_client);
    let documentPath: string | null = null;

    if (bankDocumentFile) {
      const extension = bankDocumentFile.name.split(".").pop() ?? "bin";
      const fileName = `${crypto.randomUUID()}.${extension}`;
      const { data, error } = await supabase!.storage
        .from("module3-documents")
        .upload(fileName, bankDocumentFile, { upsert: false });
      if (error) {
        setDataError(error.message);
        return;
      }
      documentPath = data.path;
    }

    const payload = {
      ...bankForm,
      chassis_no: bankForm.chassis_no.trim(),
      banker_name: bankForm.banker_name || null,
      client_booking_date: bankForm.client_booking_date || null,
      total_sale_price: totalSalePrice,
      amount_received_from_client: amountReceived,
      balance_due: totalSalePrice - amountReceived,
      delivery_deadline: bankForm.delivery_deadline || null,
      comments: bankForm.comments || null,
      ...(documentPath ? { bank_document_path: documentPath } : {}),
    };

    if (editingBankId) {
      const { error } = await supabase!.from("bank_finance_cases").update(payload).eq("id", editingBankId);
      if (error) {
        setDataError(error.message);
        return;
      }
    } else {
      const { error } = await supabase!.from("bank_finance_cases").insert(payload);
      if (error) {
        setDataError(error.message);
        return;
      }
    }

    setBankForm(initialBankForm);
    setBankDocumentFile(null);
    setEditingBankId(null);
    await refreshAllData();
  }

  async function deleteRecord(table: "dealer_purchases" | "inventory_sales" | "bank_finance_cases", id: string) {
    if (!supabase) return;
    const accepted = window.confirm("Delete this record?");
    if (!accepted) return;
    const { error } = await supabase!.from(table).delete().eq("id", id);
    if (error) {
      setDataError(error.message);
      return;
    }
    await refreshAllData();
  }

  async function moveToInventory(record: DealerPurchaseRecord) {
    if (!supabase) return;
    const { count, error: countError } = await supabase
      .from("inventory_sales")
      .select("id", { count: "exact", head: true })
      .eq("chassis_no", record.chassis_no);
    if (countError) {
      setDataError(countError.message);
      return;
    }

    if ((count ?? 0) > 0) {
      const proceed = window.confirm(
        `A record for chassis ${record.chassis_no} already exists in Inventory. Create a duplicate copy anyway?`,
      );
      if (!proceed) return;
    }

    const payload = {
      car_make: record.car_make,
      model: record.model,
      color: record.color,
      chassis_no: record.chassis_no,
      car_status: "In Stock" as InventoryCarStatus,
      payment_type: "Cash" as PaymentType,
      total_sale_price: 0,
      amount_received_from_client: 0,
      balance_due: 0,
    };
    const { error } = await supabase!.from("inventory_sales").insert(payload);
    if (error) {
      setDataError(error.message);
      return;
    }
    await refreshAllData();
    setActiveModule("module2");
  }

  async function moveToBankFinance(record: InventoryRecord) {
    if (!supabase) return;
    const { count, error: countError } = await supabase
      .from("bank_finance_cases")
      .select("id", { count: "exact", head: true })
      .eq("chassis_no", record.chassis_no);
    if (countError) {
      setDataError(countError.message);
      return;
    }

    if ((count ?? 0) > 0) {
      const proceed = window.confirm(
        `A record for chassis ${record.chassis_no} already exists in Bank Finance. Create a duplicate copy anyway?`,
      );
      if (!proceed) return;
    }

    const payload = {
      car_make: record.car_make,
      model: record.model,
      color: record.color,
      chassis_no: record.chassis_no,
      car_status: "In Process" as BankCarStatus,
      client_name: record.client_name ?? "",
      bank_name: record.bank_name ?? "",
      banker_name: record.banker_name ?? null,
      client_booking_date: record.client_booking_date,
      total_sale_price: record.total_sale_price ?? 0,
      amount_received_from_client: record.amount_received_from_client ?? 0,
      balance_due: record.balance_due ?? 0,
      delivery_deadline: record.delivery_deadline,
      comments: record.comments,
    };
    const { error } = await supabase!.from("bank_finance_cases").insert(payload);
    if (error) {
      setDataError(error.message);
      return;
    }
    await refreshAllData();
    setActiveModule("module3");
  }

  function getFileUrl(bucket: "module2-receipts" | "module3-documents", path: string | null): string | null {
    if (!path || !supabase) return null;
    return supabase!.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  if (authLoading) {
    return <main className="centered">Loading authentication...</main>;
  }

  if (!session) {
    return (
      <main className="auth-shell">
        <form className="panel auth-panel" onSubmit={handleAuthSubmit}>
          <h1>Car Finance Tracker Login</h1>
          <p className="muted">Use Supabase Auth to access the shared, multi-user database.</p>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button type="submit">{isSignUp ? "Create Account" : "Login"}</button>
          <button
            type="button"
            className="secondary"
            onClick={() => setIsSignUp((previous) => !previous)}
          >
            {isSignUp ? "Have an account? Login" : "Need an account? Sign up"}
          </button>
          {authError ? <p className="error">{authError}</p> : null}
        </form>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <h2>VH Motors</h2>
        <p className="muted">{session.user.email}</p>
        <nav>
          <button
            className={activeModule === "module1" ? "active" : ""}
            onClick={() => setActiveModule("module1")}
          >
            Module 1: Dealer Purchase
          </button>
          <button
            className={activeModule === "module2" ? "active" : ""}
            onClick={() => setActiveModule("module2")}
          >
            Module 2: Inventory & Client Sales
          </button>
          <button
            className={activeModule === "module3" ? "active" : ""}
            onClick={() => setActiveModule("module3")}
          >
            Module 3: Bank Finance
          </button>
        </nav>
        <button onClick={handleSignOut} className="secondary">
          Logout
        </button>
      </aside>

      <section className="content">
        <div className="title-row">
          <h1>Car Dealer → Inventory → Bank Finance Tracker</h1>
          <button onClick={() => void refreshAllData()} disabled={loadingData}>
            {loadingData ? "Refreshing..." : "Refresh Data"}
          </button>
        </div>
        {dataError ? <p className="error">{dataError}</p> : null}

        {activeModule === "module1" ? (
          <section className="panel">
            <h2>Module 1: Dealer Purchase Tracker</h2>
            <form className="grid-form" onSubmit={submitDealerForm}>
              <label>
                Dealer Name
                <input
                  value={dealerForm.dealer_name}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, dealer_name: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Car Make
                <input
                  value={dealerForm.car_make}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, car_make: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Model
                <input
                  value={dealerForm.model}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, model: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Chassis No
                <input
                  value={dealerForm.chassis_no}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, chassis_no: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Color
                <input
                  value={dealerForm.color}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, color: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Booking Date
                <input
                  type="date"
                  value={dealerForm.booking_date}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, booking_date: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Promised Delivery Date
                <input
                  type="date"
                  value={dealerForm.promised_delivery_date}
                  onChange={(event) =>
                    setDealerForm((previous) => ({
                      ...previous,
                      promised_delivery_date: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Status
                <select
                  value={dealerForm.status}
                  onChange={(event) =>
                    setDealerForm((previous) => ({
                      ...previous,
                      status: event.target.value as DealerStatus,
                    }))
                  }
                >
                  {dealerStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Payment Given
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={dealerForm.payment_given}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, payment_given: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Total Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={dealerForm.total_price}
                  onChange={(event) =>
                    setDealerForm((previous) => ({ ...previous, total_price: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Payment Left (auto)
                <input
                  value={(toNumber(dealerForm.total_price) - toNumber(dealerForm.payment_given)).toFixed(2)}
                  readOnly
                />
              </label>
              <div className="actions">
                <button type="submit">{editingDealerId ? "Update Record" : "Add Record"}</button>
                {editingDealerId ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setDealerForm(initialDealerForm);
                      setEditingDealerId(null);
                    }}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </form>

            <div className="filters">
              <label>
                Filter by Status
                <select
                  value={dealerFilterStatus}
                  onChange={(event) => setDealerFilterStatus(event.target.value)}
                >
                  <option value="">All</option>
                  {dealerStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Filter by Dealer Name
                <input
                  value={dealerFilterName}
                  onChange={(event) => setDealerFilterName(event.target.value)}
                  placeholder="Dealer name..."
                />
              </label>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Dealer</th>
                    <th>Car</th>
                    <th>Chassis No</th>
                    <th>Status</th>
                    <th>Booking</th>
                    <th>Promised Delivery</th>
                    <th>Payment Left</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModule1.map((record) => (
                    <tr key={record.id}>
                      <td>{record.dealer_name}</td>
                      <td>
                        {record.car_make} {record.model} ({record.color})
                      </td>
                      <td>{record.chassis_no}</td>
                      <td>
                        <span className={statusClassMap[record.status]}>{record.status}</span>
                      </td>
                      <td>{record.booking_date}</td>
                      <td>{record.promised_delivery_date}</td>
                      <td>{formatMoney(record.payment_left)}</td>
                      <td className="row-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDealerId(record.id);
                            setDealerForm({
                              dealer_name: record.dealer_name,
                              car_make: record.car_make,
                              model: record.model,
                              chassis_no: record.chassis_no,
                              color: record.color,
                              booking_date: record.booking_date,
                              promised_delivery_date: record.promised_delivery_date,
                              status: record.status,
                              payment_given: String(record.payment_given),
                              total_price: String(record.total_price),
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => void deleteRecord("dealer_purchases", record.id)}
                        >
                          Delete
                        </button>
                        {record.status === "Received" ? (
                          <button type="button" onClick={() => void moveToInventory(record)}>
                            Move to Inventory
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {activeModule === "module2" ? (
          <section className="panel">
            <h2>Module 2: Inventory & Client Sales Tracker</h2>

            <div className="card-grid">
              <article className="metric-card">
                <h3>Total Cars in Stock</h3>
                <p>{module2Summary.inStock}</p>
              </article>
              <article className="metric-card">
                <h3>Total Cars Booked by Client</h3>
                <p>{module2Summary.bookedByClient}</p>
              </article>
              <article className="metric-card">
                <h3>Total Finance Sales</h3>
                <p>{module2Summary.financeSales}</p>
              </article>
              <article className="metric-card">
                <h3>Total Cash Sales</h3>
                <p>{module2Summary.cashSales}</p>
              </article>
            </div>

            <form className="grid-form" onSubmit={submitInventoryForm}>
              <label>
                Car Make
                <input
                  value={inventoryForm.car_make}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, car_make: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Model
                <input
                  value={inventoryForm.model}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, model: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Color
                <input
                  value={inventoryForm.color}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, color: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Chassis No
                <input
                  value={inventoryForm.chassis_no}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, chassis_no: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Car Status
                <select
                  value={inventoryForm.car_status}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      car_status: event.target.value as InventoryCarStatus,
                    }))
                  }
                >
                  {inventoryStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              {inventoryForm.car_status === "Booked by Client" ? (
                <label>
                  Client Name
                  <input
                    value={inventoryForm.client_name}
                    onChange={(event) =>
                      setInventoryForm((previous) => ({ ...previous, client_name: event.target.value }))
                    }
                    required
                  />
                </label>
              ) : null}
              <label>
                Broker Name
                <input
                  value={inventoryForm.broker_name}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, broker_name: event.target.value }))
                  }
                />
              </label>
              <label>
                Payment Type
                <select
                  value={inventoryForm.payment_type}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      payment_type: event.target.value as PaymentType,
                    }))
                  }
                >
                  {paymentTypes.map((paymentType) => (
                    <option key={paymentType} value={paymentType}>
                      {paymentType}
                    </option>
                  ))}
                </select>
              </label>
              {inventoryForm.payment_type === "Bank Finance" ? (
                <>
                  <label>
                    Bank Name
                    <input
                      value={inventoryForm.bank_name}
                      onChange={(event) =>
                        setInventoryForm((previous) => ({ ...previous, bank_name: event.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Banker Name
                    <input
                      value={inventoryForm.banker_name}
                      onChange={(event) =>
                        setInventoryForm((previous) => ({ ...previous, banker_name: event.target.value }))
                      }
                      required
                    />
                  </label>
                </>
              ) : null}
              <label>
                Client Booking Date
                <input
                  type="date"
                  value={inventoryForm.client_booking_date}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      client_booking_date: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Total Sale Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={inventoryForm.total_sale_price}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      total_sale_price: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Amount Received from Client
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={inventoryForm.amount_received_from_client}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      amount_received_from_client: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Balance Due (auto)
                <input
                  value={(
                    toNumber(inventoryForm.total_sale_price) -
                    toNumber(inventoryForm.amount_received_from_client)
                  ).toFixed(2)}
                  readOnly
                />
              </label>
              <label>
                Delivery Deadline
                <input
                  type="date"
                  value={inventoryForm.delivery_deadline}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({
                      ...previous,
                      delivery_deadline: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="full-width">
                Comments
                <textarea
                  value={inventoryForm.comments}
                  onChange={(event) =>
                    setInventoryForm((previous) => ({ ...previous, comments: event.target.value }))
                  }
                />
              </label>
              <label className="full-width">
                Receipt Upload (image or PDF)
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => setInventoryReceiptFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <div className="actions">
                <button type="submit">{editingInventoryId ? "Update Record" : "Add Record"}</button>
                {editingInventoryId ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setInventoryForm(initialInventoryForm);
                      setEditingInventoryId(null);
                      setInventoryReceiptFile(null);
                    }}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </form>

            <div className="filters">
              <label>
                Filter by Car Status
                <select
                  value={inventoryFilterStatus}
                  onChange={(event) => setInventoryFilterStatus(event.target.value)}
                >
                  <option value="">All</option>
                  {inventoryStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Filter by Payment Type
                <select
                  value={inventoryFilterPaymentType}
                  onChange={(event) => setInventoryFilterPaymentType(event.target.value)}
                >
                  <option value="">All</option>
                  {paymentTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Car</th>
                    <th>Chassis</th>
                    <th>Car Status</th>
                    <th>Payment Type</th>
                    <th>Client</th>
                    <th>Bank / Banker</th>
                    <th>Balance Due</th>
                    <th>Receipt</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModule2.map((record) => (
                    <tr key={record.id}>
                      <td>
                        {record.car_make} {record.model} ({record.color})
                      </td>
                      <td>{record.chassis_no}</td>
                      <td>
                        <span className={statusClassMap[record.car_status]}>{record.car_status}</span>
                      </td>
                      <td>
                        <span className={statusClassMap[record.payment_type]}>{record.payment_type}</span>
                      </td>
                      <td>{record.client_name ?? "—"}</td>
                      <td>
                        {record.bank_name ?? "—"} / {record.banker_name ?? "—"}
                      </td>
                      <td>{formatMoney(record.balance_due)}</td>
                      <td>
                        {record.receipt_path ? (
                          <FilePreview url={getFileUrl("module2-receipts", record.receipt_path)} />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="row-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInventoryId(record.id);
                            setInventoryForm({
                              car_make: record.car_make,
                              model: record.model,
                              color: record.color,
                              chassis_no: record.chassis_no,
                              car_status: record.car_status,
                              client_name: record.client_name ?? "",
                              broker_name: record.broker_name ?? "",
                              payment_type: record.payment_type,
                              bank_name: record.bank_name ?? "",
                              banker_name: record.banker_name ?? "",
                              client_booking_date: record.client_booking_date ?? "",
                              total_sale_price: String(record.total_sale_price),
                              amount_received_from_client: String(record.amount_received_from_client),
                              delivery_deadline: record.delivery_deadline ?? "",
                              comments: record.comments ?? "",
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => void deleteRecord("inventory_sales", record.id)}
                        >
                          Delete
                        </button>
                        {record.payment_type === "Bank Finance" ? (
                          <button type="button" onClick={() => void moveToBankFinance(record)}>
                            Move to Bank Finance
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {activeModule === "module3" ? (
          <section className="panel">
            <h2>Module 3: Bank Finance Tracker</h2>

            <div className="card-grid">
              <article className="metric-card">
                <h3>Total Cars in Bank Process</h3>
                <p>{module3Summary.inProcess}</p>
              </article>
              <article className="metric-card">
                <h3>Total Approved</h3>
                <p>{module3Summary.approved}</p>
              </article>
              <article className="metric-card">
                <h3>Distinct Bank Names</h3>
                <p>{module3Summary.distinctBankNames}</p>
              </article>
              <article className="metric-card">
                <h3>Total Finance Value</h3>
                <p>{formatMoney(module3Summary.totalFinanceValue)}</p>
              </article>
            </div>

            <form className="grid-form" onSubmit={submitBankForm}>
              <label>
                Car Make
                <input
                  value={bankForm.car_make}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, car_make: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Model
                <input
                  value={bankForm.model}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, model: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Color
                <input
                  value={bankForm.color}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, color: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Chassis No
                <input
                  value={bankForm.chassis_no}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, chassis_no: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Car Status
                <select
                  value={bankForm.car_status}
                  onChange={(event) =>
                    setBankForm((previous) => ({
                      ...previous,
                      car_status: event.target.value as BankCarStatus,
                    }))
                  }
                >
                  {bankStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Client Name
                <input
                  value={bankForm.client_name}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, client_name: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Bank Name
                <input
                  value={bankForm.bank_name}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, bank_name: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Banker Name
                <input
                  value={bankForm.banker_name}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, banker_name: event.target.value }))
                  }
                />
              </label>
              <label>
                Client Booking Date
                <input
                  type="date"
                  value={bankForm.client_booking_date}
                  onChange={(event) =>
                    setBankForm((previous) => ({
                      ...previous,
                      client_booking_date: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Total Sale Price
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bankForm.total_sale_price}
                  onChange={(event) =>
                    setBankForm((previous) => ({
                      ...previous,
                      total_sale_price: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Amount Received from Client
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={bankForm.amount_received_from_client}
                  onChange={(event) =>
                    setBankForm((previous) => ({
                      ...previous,
                      amount_received_from_client: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Balance Due (auto)
                <input
                  value={(
                    toNumber(bankForm.total_sale_price) - toNumber(bankForm.amount_received_from_client)
                  ).toFixed(2)}
                  readOnly
                />
              </label>
              <label>
                Delivery Deadline
                <input
                  type="date"
                  value={bankForm.delivery_deadline}
                  onChange={(event) =>
                    setBankForm((previous) => ({
                      ...previous,
                      delivery_deadline: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="full-width">
                Comments
                <textarea
                  value={bankForm.comments}
                  onChange={(event) =>
                    setBankForm((previous) => ({ ...previous, comments: event.target.value }))
                  }
                />
              </label>
              <label className="full-width">
                Bank Documents Upload (image or PDF)
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => setBankDocumentFile(event.target.files?.[0] ?? null)}
                />
              </label>
              <div className="actions">
                <button type="submit">{editingBankId ? "Update Record" : "Add Record"}</button>
                {editingBankId ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setBankForm(initialBankForm);
                      setEditingBankId(null);
                      setBankDocumentFile(null);
                    }}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </form>

            <div className="filters">
              <label>
                Filter by Bank Name
                <input
                  value={bankFilterName}
                  onChange={(event) => setBankFilterName(event.target.value)}
                  placeholder="Bank name..."
                />
              </label>
              <label>
                Filter by Car Status
                <select value={bankFilterStatus} onChange={(event) => setBankFilterStatus(event.target.value)}>
                  <option value="">All</option>
                  {bankStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Car</th>
                    <th>Chassis</th>
                    <th>Car Status</th>
                    <th>Client</th>
                    <th>Bank / Banker</th>
                    <th>Booking Date</th>
                    <th>Balance Due</th>
                    <th>Bank Document</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModule3.map((record) => (
                    <tr key={record.id}>
                      <td>
                        {record.car_make} {record.model} ({record.color})
                      </td>
                      <td>{record.chassis_no}</td>
                      <td>
                        <span className={statusClassMap[record.car_status]}>{record.car_status}</span>
                      </td>
                      <td>{record.client_name}</td>
                      <td>
                        {record.bank_name} / {record.banker_name ?? "—"}
                      </td>
                      <td>{displayDate(record.client_booking_date)}</td>
                      <td>{formatMoney(record.balance_due)}</td>
                      <td>
                        {record.bank_document_path ? (
                          <FilePreview url={getFileUrl("module3-documents", record.bank_document_path)} />
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="row-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBankId(record.id);
                            setBankForm({
                              car_make: record.car_make,
                              model: record.model,
                              color: record.color,
                              chassis_no: record.chassis_no,
                              car_status: record.car_status,
                              client_name: record.client_name,
                              bank_name: record.bank_name,
                              banker_name: record.banker_name ?? "",
                              client_booking_date: record.client_booking_date ?? "",
                              total_sale_price: String(record.total_sale_price),
                              amount_received_from_client: String(record.amount_received_from_client),
                              delivery_deadline: record.delivery_deadline ?? "",
                              comments: record.comments ?? "",
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => void deleteRecord("bank_finance_cases", record.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function FilePreview({ url }: { url: string | null }) {
  if (!url) return null;
  const isPdf = url.toLowerCase().includes(".pdf");
  if (isPdf) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="file-link">
        PDF Document
      </a>
    );
  }
  return (
    <Image
      src={url}
      alt="Uploaded document thumbnail"
      className="thumbnail"
      width={76}
      height={76}
      unoptimized
    />
  );
}

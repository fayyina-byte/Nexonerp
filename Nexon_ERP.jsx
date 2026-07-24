import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Building2, Users, Wallet, ClipboardList, Plus, Trash2,
  Loader2, AlertCircle, UserCog, Landmark, Receipt, Banknote, CalendarClock,
  PlayCircle, CheckCircle2, FolderKanban, Truck, HardHat, PackageSearch,
  AlertTriangle, ShieldCheck,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const NAVY = "#1F3864";
const STEEL = "#2E75B6";
const AMBER = "#8A5A16";
const AMBER_BG = "#FBEFDD";
const PAGE_BG = "#F4F6F9";
const BORDER = "#E1E6ED";
const STORAGE_KEY = "nexon-erp-state";

const ROLES = ["Admin", "Finance", "HR", "Project Manager", "Procurement", "Technician"];
const ACCOUNT_TYPES = ["Asset", "Liability", "Equity", "Income", "Expense"];
const PROJECT_STATUSES = ["Planning", "In progress", "On hold", "Completed"];
const PO_STATUSES = ["Pending", "Ordered", "Received", "Cancelled"];
const ASSET_CATEGORIES = ["Motor", "Panel / switchgear", "Generator", "Tool", "Vehicle", "Other"];
const ASSET_STATUSES = ["Active", "In maintenance", "Retired"];

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = (new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24);
  return Math.ceil(diff);
}

const genId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function defaultData() {
  return {
    company: { name: "", tin: "", phone: "", address: "", sites: [] },
    users: [],
    accounts: [
      { id: genId(), code: "1000", name: "Cash & Bank", type: "Asset" },
      { id: genId(), code: "1100", name: "Accounts Receivable", type: "Asset" },
      { id: genId(), code: "2000", name: "Accounts Payable", type: "Liability" },
      { id: genId(), code: "4000", name: "Project Revenue", type: "Income" },
      { id: genId(), code: "5000", name: "Project Costs", type: "Expense" },
      { id: genId(), code: "5100", name: "Payroll Expense", type: "Expense" },
    ],
    transactions: [],
    employees: [],
    timesheets: [],
    payrollRuns: [],
    projects: [],
    vendors: [],
    purchaseOrders: [],
    inventory: [],
    assets: [],
  };
}

function fmtETB(n) {
  const v = Number.isFinite(n) ? n : 0;
  return "ETB " + v.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function Spinner({ label }) {
  return (
    <div className="flex items-center justify-center gap-2 py-24 text-slate-500">
      <Loader2 className="animate-spin" size={20} />
      <span className="text-sm">{label}</span>
    </div>
  );
}

function SectionCard({ title, icon, children, right }) {
  return (
    <div className="bg-white rounded-lg border" style={{ borderColor: BORDER }}>
      <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: BORDER }}>
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-semibold text-sm tracking-wide" style={{ color: NAVY }}>{title}</h3>
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      {children}
    </label>
  );
}

const inputCls = "border rounded-md px-3 py-2 text-sm outline-none focus:ring-2";
const inputStyle = { borderColor: BORDER };

function Btn({ children, onClick, variant = "primary", type = "button", size = "md" }) {
  const base = "inline-flex items-center gap-1.5 rounded-md font-medium transition disabled:opacity-50";
  const sizes = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm";
  const styles =
    variant === "primary"
      ? { background: NAVY, color: "white" }
      : variant === "danger"
      ? { background: "#FBEAEA", color: "#9B2C2C" }
      : { background: "white", color: NAVY, border: `1px solid ${BORDER}` };
  return (
    <button type={type} onClick={onClick} className={`${base} ${sizes}`} style={styles}>
      {children}
    </button>
  );
}

function Th({ children }) {
  return <th className="text-left font-medium text-xs uppercase tracking-wide text-slate-500 px-3 py-2">{children}</th>;
}
function Td({ children, mono }) {
  return <td className={`px-3 py-2 text-sm ${mono ? "font-mono" : ""}`} style={{ color: "#2B2F36" }}>{children}</td>;
}
function EmptyRow({ colSpan, text }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-8 text-center text-sm text-slate-400">{text}</td>
    </tr>
  );
}

// ---------- Dashboard ----------
function Dashboard({ data }) {
  const cashBalance = useMemo(() => {
    let bal = 0;
    for (const t of data.transactions) {
      bal += t.type === "Credit" ? Number(t.amount) : -Number(t.amount);
    }
    return bal;
  }, [data.transactions]);

  const monthlyPayroll = useMemo(
    () => data.employees.reduce((s, e) => s + (Number(e.monthlySalary) || 0), 0),
    [data.employees]
  );

  const chartData = useMemo(() => {
    const byMonth = {};
    for (const t of data.transactions) {
      const m = (t.date || "").slice(0, 7) || "Unknown";
      byMonth[m] = byMonth[m] || { month: m, income: 0, expense: 0 };
      if (t.type === "Credit") byMonth[m].income += Number(t.amount) || 0;
      else byMonth[m].expense += Number(t.amount) || 0;
    }
    return Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month));
  }, [data.transactions]);

  const activeProjects = data.projects.filter((p) => p.status === "In progress").length;
  const lowStock = data.inventory.filter((i) => Number(i.reorderLevel) > 0 && Number(i.quantity) <= Number(i.reorderLevel)).length;
  const calibrationDue = data.assets.filter((a) => {
    const d = daysUntil(a.calibrationDue);
    return d !== null && d <= 30;
  }).length;

  const cards = [
    { label: "Employees", value: data.employees.length, icon: <Users size={16} /> },
    { label: "System users", value: data.users.length, icon: <UserCog size={16} /> },
    { label: "Cash position", value: fmtETB(cashBalance), icon: <Wallet size={16} /> },
    { label: "Monthly payroll", value: fmtETB(monthlyPayroll), icon: <Banknote size={16} /> },
    { label: "Active projects", value: activeProjects, icon: <FolderKanban size={16} /> },
    { label: "Low-stock items", value: lowStock, icon: <PackageSearch size={16} />, warn: lowStock > 0 },
    { label: "Assets due calibration", value: calibrationDue, icon: <ShieldCheck size={16} />, warn: calibrationDue > 0 },
    { label: "Registered assets", value: data.assets.length, icon: <HardHat size={16} /> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-lg border p-4" style={{ borderColor: c.warn ? "#F0C4A8" : BORDER }}>
            <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium mb-2">
              {c.icon}
              {c.label}
            </div>
            <div className="text-xl font-semibold" style={{ color: c.warn ? "#B23B3B" : NAVY }}>{c.value}</div>
          </div>
        ))}
      </div>

      <SectionCard title="Income vs. expense by month" icon={<Landmark size={16} color={STEEL} />}>
        {chartData.length === 0 ? (
          <p className="text-sm text-slate-400 py-10 text-center">No finance transactions recorded yet.</p>
        ) : (
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={BORDER} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => fmtETB(v)} />
                <Bar dataKey="income" fill={STEEL} radius={[3, 3, 0, 0]} />
                <Bar dataKey="expense" fill={AMBER} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </SectionCard>

      {!data.company.name && (
        <div className="flex items-center gap-2 rounded-md px-4 py-3 text-sm" style={{ background: AMBER_BG, color: AMBER }}>
          <AlertCircle size={16} />
          Company profile isn't set up yet. Head to "Company setup" to get started.
        </div>
      )}
    </div>
  );
}

// ---------- Company Setup ----------
function CompanySetup({ data, update }) {
  const [form, setForm] = useState(data.company);
  const [site, setSite] = useState("");

  useEffect(() => setForm(data.company), [data.company]);

  const save = () => update({ ...data, company: form });
  const addSite = () => {
    if (!site.trim()) return;
    const next = { ...form, sites: [...form.sites, site.trim()] };
    setForm(next);
    update({ ...data, company: next });
    setSite("");
  };
  const removeSite = (i) => {
    const next = { ...form, sites: form.sites.filter((_, idx) => idx !== i) };
    setForm(next);
    update({ ...data, company: next });
  };

  return (
    <SectionCard title="Company profile" icon={<Building2 size={16} color={STEEL} />}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <Field label="Company name">
          <input className={inputCls} style={inputStyle} value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nexon Engineering PLC" />
        </Field>
        <Field label="TIN">
          <input className={inputCls} style={inputStyle} value={form.tin}
            onChange={(e) => setForm({ ...form, tin: e.target.value })}
            placeholder="0000000000" />
        </Field>
        <Field label="Phone">
          <input className={inputCls} style={inputStyle} value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+251 9xx xxx xxx" />
        </Field>
        <Field label="Head office address">
          <input className={inputCls} style={inputStyle} value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Addis Ababa, Ethiopia" />
        </Field>
      </div>

      <div className="mb-4">
        <Btn onClick={save}>Save company profile</Btn>
      </div>

      <div className="border-t pt-4" style={{ borderColor: BORDER }}>
        <p className="text-xs font-medium text-slate-500 mb-2">Sites and workshops</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {form.sites.length === 0 && <span className="text-sm text-slate-400">No sites added yet.</span>}
          {form.sites.map((s, i) => (
            <span key={i} className="flex items-center gap-1.5 text-sm rounded-full pl-3 pr-1.5 py-1"
              style={{ background: "#EAF1F8", color: NAVY }}>
              {s}
              <button onClick={() => removeSite(i)} className="rounded-full hover:bg-white/60 p-0.5">
                <Trash2 size={12} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input className={inputCls} style={{ ...inputStyle, width: 260 }} value={site}
            onChange={(e) => setSite(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addSite()}
            placeholder="e.g. Bole Workshop" />
          <Btn variant="secondary" onClick={addSite}><Plus size={14} /> Add site</Btn>
        </div>
      </div>
    </SectionCard>
  );
}

// ---------- Users & Roles ----------
function UsersRoles({ data, update }) {
  const [form, setForm] = useState({ name: "", email: "", role: ROLES[0] });

  const add = () => {
    if (!form.name.trim() || !form.email.trim()) return;
    update({ ...data, users: [...data.users, { id: genId(), ...form }] });
    setForm({ name: "", email: "", role: ROLES[0] });
  };
  const remove = (id) => update({ ...data, users: data.users.filter((u) => u.id !== id) });

  return (
    <SectionCard title="Users and permissions" icon={<UserCog size={16} color={STEEL} />}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
        <input className={inputCls} style={inputStyle} placeholder="Full name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={inputCls} style={inputStyle} placeholder="Email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <select className={inputCls} style={inputStyle} value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <Btn onClick={add}><Plus size={14} /> Add user</Btn>
      </div>

      <table className="w-full border-collapse">
        <thead><tr className="border-b" style={{ borderColor: BORDER }}>
          <Th>Name</Th><Th>Email</Th><Th>Role</Th><Th></Th>
        </tr></thead>
        <tbody>
          {data.users.length === 0 && <EmptyRow colSpan={4} text="No users added yet." />}
          {data.users.map((u) => (
            <tr key={u.id} className="border-b" style={{ borderColor: BORDER }}>
              <Td>{u.name}</Td>
              <Td>{u.email}</Td>
              <Td><span className="text-xs font-medium rounded-full px-2 py-0.5" style={{ background: "#EAF1F8", color: NAVY }}>{u.role}</span></Td>
              <Td><button onClick={() => remove(u.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
            </tr>
          ))}
        </tbody>
      </table>
    </SectionCard>
  );
}

// ---------- Finance & Accounting ----------
function Finance({ data, update }) {
  const [tab, setTab] = useState("accounts");
  const [acctForm, setAcctForm] = useState({ code: "", name: "", type: ACCOUNT_TYPES[0] });
  const [txnForm, setTxnForm] = useState({ date: "", accountId: "", type: "Debit", amount: "", costCenter: "", description: "" });

  const balances = useMemo(() => {
    const map = {};
    for (const a of data.accounts) map[a.id] = 0;
    for (const t of data.transactions) {
      if (!map.hasOwnProperty(t.accountId)) continue;
      map[t.accountId] += t.type === "Debit" ? Number(t.amount) : -Number(t.amount);
    }
    return map;
  }, [data.accounts, data.transactions]);

  const addAccount = () => {
    if (!acctForm.code.trim() || !acctForm.name.trim()) return;
    update({ ...data, accounts: [...data.accounts, { id: genId(), ...acctForm }] });
    setAcctForm({ code: "", name: "", type: ACCOUNT_TYPES[0] });
  };
  const removeAccount = (id) => update({ ...data, accounts: data.accounts.filter((a) => a.id !== id) });

  const addTxn = () => {
    if (!txnForm.date || !txnForm.accountId || !txnForm.amount) return;
    update({ ...data, transactions: [...data.transactions, { id: genId(), ...txnForm }] });
    setTxnForm({ date: "", accountId: "", type: "Debit", amount: "", costCenter: "", description: "" });
  };
  const removeTxn = (id) => update({ ...data, transactions: data.transactions.filter((t) => t.id !== id) });

  const acctName = (id) => data.accounts.find((a) => a.id === id)?.name || "—";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Btn variant={tab === "accounts" ? "primary" : "secondary"} size="sm" onClick={() => setTab("accounts")}>Chart of accounts</Btn>
        <Btn variant={tab === "transactions" ? "primary" : "secondary"} size="sm" onClick={() => setTab("transactions")}>Transactions</Btn>
      </div>

      {tab === "accounts" && (
        <SectionCard title="Chart of accounts" icon={<Landmark size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
            <input className={inputCls} style={inputStyle} placeholder="Code" value={acctForm.code}
              onChange={(e) => setAcctForm({ ...acctForm, code: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Account name" value={acctForm.name}
              onChange={(e) => setAcctForm({ ...acctForm, name: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={acctForm.type}
              onChange={(e) => setAcctForm({ ...acctForm, type: e.target.value })}>
              {ACCOUNT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <Btn onClick={addAccount}><Plus size={14} /> Add account</Btn>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Code</Th><Th>Name</Th><Th>Type</Th><Th>Balance</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.accounts.length === 0 && <EmptyRow colSpan={5} text="No accounts yet." />}
              {data.accounts.map((a) => (
                <tr key={a.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td mono>{a.code}</Td>
                  <Td>{a.name}</Td>
                  <Td>{a.type}</Td>
                  <Td mono>{fmtETB(balances[a.id] || 0)}</Td>
                  <Td><button onClick={() => removeAccount(a.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}

      {tab === "transactions" && (
        <SectionCard title="General ledger transactions" icon={<Receipt size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-4">
            <input type="date" className={inputCls} style={inputStyle} value={txnForm.date}
              onChange={(e) => setTxnForm({ ...txnForm, date: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={txnForm.accountId}
              onChange={(e) => setTxnForm({ ...txnForm, accountId: e.target.value })}>
              <option value="">Account</option>
              {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
            </select>
            <select className={inputCls} style={inputStyle} value={txnForm.type}
              onChange={(e) => setTxnForm({ ...txnForm, type: e.target.value })}>
              <option>Debit</option><option>Credit</option>
            </select>
            <input type="number" className={inputCls} style={inputStyle} placeholder="Amount (ETB)" value={txnForm.amount}
              onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Project / cost center" value={txnForm.costCenter}
              onChange={(e) => setTxnForm({ ...txnForm, costCenter: e.target.value })} />
            <Btn onClick={addTxn}><Plus size={14} /> Add entry</Btn>
          </div>
          <input className={inputCls} style={{ ...inputStyle, width: "100%", marginBottom: 16 }} placeholder="Description"
            value={txnForm.description} onChange={(e) => setTxnForm({ ...txnForm, description: e.target.value })} />

          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Date</Th><Th>Account</Th><Th>Type</Th><Th>Amount</Th><Th>Cost center</Th><Th>Description</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.transactions.length === 0 && <EmptyRow colSpan={7} text="No transactions recorded yet." />}
              {data.transactions.slice().reverse().map((t) => (
                <tr key={t.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td mono>{t.date}</Td>
                  <Td>{acctName(t.accountId)}</Td>
                  <Td>{t.type}</Td>
                  <Td mono>{fmtETB(Number(t.amount))}</Td>
                  <Td>{t.costCenter || "—"}</Td>
                  <Td>{t.description || "—"}</Td>
                  <Td><button onClick={() => removeTxn(t.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}
    </div>
  );
}

// ---------- HR & Payroll ----------
function HR({ data, update }) {
  const [tab, setTab] = useState("employees");
  const [empForm, setEmpForm] = useState({ name: "", title: "", site: "", monthlySalary: "" });
  const [tsForm, setTsForm] = useState({ employeeId: "", date: "", project: "", hours: "" });
  const [payrollMonth, setPayrollMonth] = useState("");

  const addEmp = () => {
    if (!empForm.name.trim()) return;
    update({ ...data, employees: [...data.employees, { id: genId(), ...empForm }] });
    setEmpForm({ name: "", title: "", site: "", monthlySalary: "" });
  };
  const removeEmp = (id) => update({ ...data, employees: data.employees.filter((e) => e.id !== id) });

  const addTs = () => {
    if (!tsForm.employeeId || !tsForm.date || !tsForm.hours) return;
    update({ ...data, timesheets: [...data.timesheets, { id: genId(), ...tsForm }] });
    setTsForm({ employeeId: "", date: "", project: "", hours: "" });
  };
  const removeTs = (id) => update({ ...data, timesheets: data.timesheets.filter((t) => t.id !== id) });

  const empName = (id) => data.employees.find((e) => e.id === id)?.name || "—";
  const totalSalary = data.employees.reduce((s, e) => s + (Number(e.monthlySalary) || 0), 0);

  const runPayroll = () => {
    if (!payrollMonth) return;
    if (data.payrollRuns.some((r) => r.month === payrollMonth)) return;
    update({
      ...data,
      payrollRuns: [...data.payrollRuns, { id: genId(), month: payrollMonth, total: totalSalary, employeeCount: data.employees.length, processedOn: new Date().toISOString().slice(0, 10) }],
    });
    setPayrollMonth("");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 flex-wrap">
        <Btn variant={tab === "employees" ? "primary" : "secondary"} size="sm" onClick={() => setTab("employees")}>Employees</Btn>
        <Btn variant={tab === "timesheets" ? "primary" : "secondary"} size="sm" onClick={() => setTab("timesheets")}>Timesheets</Btn>
        <Btn variant={tab === "payroll" ? "primary" : "secondary"} size="sm" onClick={() => setTab("payroll")}>Payroll runs</Btn>
      </div>

      {tab === "employees" && (
        <SectionCard title="Employees" icon={<Users size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
            <input className={inputCls} style={inputStyle} placeholder="Full name" value={empForm.name}
              onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Title (e.g. Electrical Technician)" value={empForm.title}
              onChange={(e) => setEmpForm({ ...empForm, title: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={empForm.site}
              onChange={(e) => setEmpForm({ ...empForm, site: e.target.value })}>
              <option value="">Site</option>
              {data.company.sites.map((s) => <option key={s}>{s}</option>)}
            </select>
            <input type="number" className={inputCls} style={inputStyle} placeholder="Monthly salary (ETB)" value={empForm.monthlySalary}
              onChange={(e) => setEmpForm({ ...empForm, monthlySalary: e.target.value })} />
            <Btn onClick={addEmp}><Plus size={14} /> Add employee</Btn>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Name</Th><Th>Title</Th><Th>Site</Th><Th>Monthly salary</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.employees.length === 0 && <EmptyRow colSpan={5} text="No employees added yet." />}
              {data.employees.map((e) => (
                <tr key={e.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td>{e.name}</Td>
                  <Td>{e.title || "—"}</Td>
                  <Td>{e.site || "—"}</Td>
                  <Td mono>{fmtETB(Number(e.monthlySalary))}</Td>
                  <Td><button onClick={() => removeEmp(e.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}

      {tab === "timesheets" && (
        <SectionCard title="Timesheets" icon={<CalendarClock size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
            <select className={inputCls} style={inputStyle} value={tsForm.employeeId}
              onChange={(e) => setTsForm({ ...tsForm, employeeId: e.target.value })}>
              <option value="">Employee</option>
              {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <input type="date" className={inputCls} style={inputStyle} value={tsForm.date}
              onChange={(e) => setTsForm({ ...tsForm, date: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Project / site" value={tsForm.project}
              onChange={(e) => setTsForm({ ...tsForm, project: e.target.value })} />
            <input type="number" className={inputCls} style={inputStyle} placeholder="Hours" value={tsForm.hours}
              onChange={(e) => setTsForm({ ...tsForm, hours: e.target.value })} />
            <Btn onClick={addTs}><Plus size={14} /> Log entry</Btn>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Employee</Th><Th>Date</Th><Th>Project</Th><Th>Hours</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.timesheets.length === 0 && <EmptyRow colSpan={5} text="No timesheet entries yet." />}
              {data.timesheets.slice().reverse().map((t) => (
                <tr key={t.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td>{empName(t.employeeId)}</Td>
                  <Td mono>{t.date}</Td>
                  <Td>{t.project || "—"}</Td>
                  <Td mono>{t.hours}</Td>
                  <Td><button onClick={() => removeTs(t.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}

      {tab === "payroll" && (
        <SectionCard title="Payroll runs" icon={<Banknote size={16} color={STEEL} />}>
          <div className="flex items-end gap-3 mb-5">
            <Field label="Payroll month">
              <input type="month" className={inputCls} style={inputStyle} value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)} />
            </Field>
            <div className="text-sm text-slate-500 mb-2">
              Projected total: <span className="font-mono font-medium" style={{ color: NAVY }}>{fmtETB(totalSalary)}</span> across {data.employees.length} employee(s)
            </div>
            <Btn onClick={runPayroll}><PlayCircle size={14} /> Run payroll</Btn>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Month</Th><Th>Employees</Th><Th>Total paid</Th><Th>Processed on</Th><Th>Status</Th>
            </tr></thead>
            <tbody>
              {data.payrollRuns.length === 0 && <EmptyRow colSpan={5} text="No payroll runs yet." />}
              {data.payrollRuns.slice().reverse().map((r) => (
                <tr key={r.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td mono>{r.month}</Td>
                  <Td>{r.employeeCount}</Td>
                  <Td mono>{fmtETB(r.total)}</Td>
                  <Td mono>{r.processedOn}</Td>
                  <Td>
                    <span className="inline-flex items-center gap-1 text-xs font-medium rounded-full px-2 py-0.5" style={{ background: "#E9F5EE", color: "#1E7A47" }}>
                      <CheckCircle2 size={12} /> Processed
                    </span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}
    </div>
  );
}

// ---------- Project Management ----------
function Projects({ data, update }) {
  const [form, setForm] = useState({ name: "", client: "", site: "", budget: "", status: PROJECT_STATUSES[0], startDate: "", endDate: "" });

  const spentByProject = useMemo(() => {
    const map = {};
    for (const t of data.transactions) {
      if (!t.costCenter) continue;
      map[t.costCenter] = (map[t.costCenter] || 0) + (t.type === "Debit" ? Number(t.amount) || 0 : 0);
    }
    return map;
  }, [data.transactions]);

  const add = () => {
    if (!form.name.trim()) return;
    update({ ...data, projects: [...data.projects, { id: genId(), ...form }] });
    setForm({ name: "", client: "", site: "", budget: "", status: PROJECT_STATUSES[0], startDate: "", endDate: "" });
  };
  const remove = (id) => update({ ...data, projects: data.projects.filter((p) => p.id !== id) });

  return (
    <SectionCard title="Projects" icon={<FolderKanban size={16} color={STEEL} />}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
        <input className={inputCls} style={inputStyle} placeholder="Project name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={inputCls} style={inputStyle} placeholder="Client" value={form.client}
          onChange={(e) => setForm({ ...form, client: e.target.value })} />
        <select className={inputCls} style={inputStyle} value={form.site}
          onChange={(e) => setForm({ ...form, site: e.target.value })}>
          <option value="">Site</option>
          {data.company.sites.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="number" className={inputCls} style={inputStyle} placeholder="Budget (ETB)" value={form.budget}
          onChange={(e) => setForm({ ...form, budget: e.target.value })} />
        <select className={inputCls} style={inputStyle} value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="date" className={inputCls} style={inputStyle} value={form.startDate}
          onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        <input type="date" className={inputCls} style={inputStyle} value={form.endDate}
          onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        <Btn onClick={add}><Plus size={14} /> Add project</Btn>
      </div>
      <p className="text-xs text-slate-400 mb-3">Tip: use the project name as the "cost center" on finance transactions to track spend against budget here.</p>

      <table className="w-full border-collapse">
        <thead><tr className="border-b" style={{ borderColor: BORDER }}>
          <Th>Project</Th><Th>Client</Th><Th>Site</Th><Th>Budget</Th><Th>Spent</Th><Th>Status</Th><Th>Timeline</Th><Th></Th>
        </tr></thead>
        <tbody>
          {data.projects.length === 0 && <EmptyRow colSpan={8} text="No projects added yet." />}
          {data.projects.map((p) => {
            const spent = spentByProject[p.name] || 0;
            const over = Number(p.budget) > 0 && spent > Number(p.budget);
            return (
              <tr key={p.id} className="border-b" style={{ borderColor: BORDER }}>
                <Td>{p.name}</Td>
                <Td>{p.client || "—"}</Td>
                <Td>{p.site || "—"}</Td>
                <Td mono>{fmtETB(Number(p.budget))}</Td>
                <Td mono>
                  <span style={over ? { color: "#B23B3B" } : undefined}>{fmtETB(spent)}</span>
                </Td>
                <Td><span className="text-xs font-medium rounded-full px-2 py-0.5" style={{ background: "#EAF1F8", color: NAVY }}>{p.status}</span></Td>
                <Td mono>{p.startDate || "—"} → {p.endDate || "—"}</Td>
                <Td><button onClick={() => remove(p.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </SectionCard>
  );
}

// ---------- Procurement & Inventory ----------
function Procurement({ data, update }) {
  const [tab, setTab] = useState("vendors");
  const [vForm, setVForm] = useState({ name: "", contact: "", phone: "", category: "" });
  const [poForm, setPoForm] = useState({ date: "", vendorId: "", project: "", description: "", amount: "", status: PO_STATUSES[0] });
  const [invForm, setInvForm] = useState({ name: "", sku: "", quantity: "", unit: "pcs", reorderLevel: "", warehouse: "" });

  const addVendor = () => {
    if (!vForm.name.trim()) return;
    update({ ...data, vendors: [...data.vendors, { id: genId(), ...vForm }] });
    setVForm({ name: "", contact: "", phone: "", category: "" });
  };
  const removeVendor = (id) => update({ ...data, vendors: data.vendors.filter((v) => v.id !== id) });

  const addPO = () => {
    if (!poForm.date || !poForm.vendorId || !poForm.amount) return;
    update({ ...data, purchaseOrders: [...data.purchaseOrders, { id: genId(), ...poForm }] });
    setPoForm({ date: "", vendorId: "", project: "", description: "", amount: "", status: PO_STATUSES[0] });
  };
  const removePO = (id) => update({ ...data, purchaseOrders: data.purchaseOrders.filter((p) => p.id !== id) });
  const vendorName = (id) => data.vendors.find((v) => v.id === id)?.name || "—";

  const addInv = () => {
    if (!invForm.name.trim()) return;
    update({ ...data, inventory: [...data.inventory, { id: genId(), ...invForm }] });
    setInvForm({ name: "", sku: "", quantity: "", unit: "pcs", reorderLevel: "", warehouse: "" });
  };
  const removeInv = (id) => update({ ...data, inventory: data.inventory.filter((i) => i.id !== id) });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 flex-wrap">
        <Btn variant={tab === "vendors" ? "primary" : "secondary"} size="sm" onClick={() => setTab("vendors")}>Vendors</Btn>
        <Btn variant={tab === "orders" ? "primary" : "secondary"} size="sm" onClick={() => setTab("orders")}>Purchase orders</Btn>
        <Btn variant={tab === "inventory" ? "primary" : "secondary"} size="sm" onClick={() => setTab("inventory")}>Inventory & spares</Btn>
      </div>

      {tab === "vendors" && (
        <SectionCard title="Vendors" icon={<Truck size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
            <input className={inputCls} style={inputStyle} placeholder="Vendor name" value={vForm.name}
              onChange={(e) => setVForm({ ...vForm, name: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Contact person" value={vForm.contact}
              onChange={(e) => setVForm({ ...vForm, contact: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Phone" value={vForm.phone}
              onChange={(e) => setVForm({ ...vForm, phone: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Supplies (e.g. cabling)" value={vForm.category}
              onChange={(e) => setVForm({ ...vForm, category: e.target.value })} />
            <Btn onClick={addVendor}><Plus size={14} /> Add vendor</Btn>
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Vendor</Th><Th>Contact</Th><Th>Phone</Th><Th>Supplies</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.vendors.length === 0 && <EmptyRow colSpan={5} text="No vendors added yet." />}
              {data.vendors.map((v) => (
                <tr key={v.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td>{v.name}</Td><Td>{v.contact || "—"}</Td><Td>{v.phone || "—"}</Td><Td>{v.category || "—"}</Td>
                  <Td><button onClick={() => removeVendor(v.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}

      {tab === "orders" && (
        <SectionCard title="Purchase orders" icon={<Receipt size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-3">
            <input type="date" className={inputCls} style={inputStyle} value={poForm.date}
              onChange={(e) => setPoForm({ ...poForm, date: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={poForm.vendorId}
              onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })}>
              <option value="">Vendor</option>
              {data.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
            <select className={inputCls} style={inputStyle} value={poForm.project}
              onChange={(e) => setPoForm({ ...poForm, project: e.target.value })}>
              <option value="">Project</option>
              {data.projects.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
            <input type="number" className={inputCls} style={inputStyle} placeholder="Amount (ETB)" value={poForm.amount}
              onChange={(e) => setPoForm({ ...poForm, amount: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={poForm.status}
              onChange={(e) => setPoForm({ ...poForm, status: e.target.value })}>
              {PO_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <Btn onClick={addPO}><Plus size={14} /> Add PO</Btn>
          </div>
          <input className={inputCls} style={{ ...inputStyle, width: "100%", marginBottom: 16 }} placeholder="What's being ordered"
            value={poForm.description} onChange={(e) => setPoForm({ ...poForm, description: e.target.value })} />
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Date</Th><Th>Vendor</Th><Th>Project</Th><Th>Description</Th><Th>Amount</Th><Th>Status</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.purchaseOrders.length === 0 && <EmptyRow colSpan={7} text="No purchase orders yet." />}
              {data.purchaseOrders.slice().reverse().map((p) => (
                <tr key={p.id} className="border-b" style={{ borderColor: BORDER }}>
                  <Td mono>{p.date}</Td><Td>{vendorName(p.vendorId)}</Td><Td>{p.project || "—"}</Td>
                  <Td>{p.description || "—"}</Td><Td mono>{fmtETB(Number(p.amount))}</Td>
                  <Td><span className="text-xs font-medium rounded-full px-2 py-0.5" style={{ background: "#EAF1F8", color: NAVY }}>{p.status}</span></Td>
                  <Td><button onClick={() => removePO(p.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionCard>
      )}

      {tab === "inventory" && (
        <SectionCard title="Inventory & spare parts" icon={<PackageSearch size={16} color={STEEL} />}>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-4">
            <input className={inputCls} style={inputStyle} placeholder="Item name" value={invForm.name}
              onChange={(e) => setInvForm({ ...invForm, name: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="SKU" value={invForm.sku}
              onChange={(e) => setInvForm({ ...invForm, sku: e.target.value })} />
            <input type="number" className={inputCls} style={inputStyle} placeholder="Quantity" value={invForm.quantity}
              onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })} />
            <input className={inputCls} style={inputStyle} placeholder="Unit (pcs, m, kg)" value={invForm.unit}
              onChange={(e) => setInvForm({ ...invForm, unit: e.target.value })} />
            <input type="number" className={inputCls} style={inputStyle} placeholder="Reorder level" value={invForm.reorderLevel}
              onChange={(e) => setInvForm({ ...invForm, reorderLevel: e.target.value })} />
            <select className={inputCls} style={inputStyle} value={invForm.warehouse}
              onChange={(e) => setInvForm({ ...invForm, warehouse: e.target.value })}>
              <option value="">Warehouse / site</option>
              {data.company.sites.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="mb-4"><Btn onClick={addInv}><Plus size={14} /> Add item</Btn></div>
          <table className="w-full border-collapse">
            <thead><tr className="border-b" style={{ borderColor: BORDER }}>
              <Th>Item</Th><Th>SKU</Th><Th>Quantity</Th><Th>Reorder level</Th><Th>Warehouse</Th><Th></Th>
            </tr></thead>
            <tbody>
              {data.inventory.length === 0 && <EmptyRow colSpan={6} text="No inventory items yet." />}
              {data.inventory.map((i) => {
                const low = Number(i.reorderLevel) > 0 && Number(i.quantity) <= Number(i.reorderLevel);
                return (
                  <tr key={i.id} className="border-b" style={{ borderColor: BORDER }}>
                    <Td>{i.name}</Td><Td mono>{i.sku || "—"}</Td>
                    <Td mono>
                      <span className="inline-flex items-center gap-1" style={low ? { color: "#B23B3B" } : undefined}>
                        {low && <AlertTriangle size={12} />}
                        {i.quantity} {i.unit}
                      </span>
                    </Td>
                    <Td mono>{i.reorderLevel || "—"}</Td><Td>{i.warehouse || "—"}</Td>
                    <Td><button onClick={() => removeInv(i.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </SectionCard>
      )}
    </div>
  );
}

// ---------- Asset & Equipment Management ----------
function Assets({ data, update }) {
  const [form, setForm] = useState({ name: "", category: ASSET_CATEGORIES[0], serialNumber: "", site: "", project: "", purchaseDate: "", warrantyExpiry: "", calibrationDue: "", status: ASSET_STATUSES[0] });

  const add = () => {
    if (!form.name.trim()) return;
    update({ ...data, assets: [...data.assets, { id: genId(), ...form }] });
    setForm({ name: "", category: ASSET_CATEGORIES[0], serialNumber: "", site: "", project: "", purchaseDate: "", warrantyExpiry: "", calibrationDue: "", status: ASSET_STATUSES[0] });
  };
  const remove = (id) => update({ ...data, assets: data.assets.filter((a) => a.id !== id) });

  return (
    <SectionCard title="Asset & equipment register" icon={<HardHat size={16} color={STEEL} />}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
        <input className={inputCls} style={inputStyle} placeholder="Asset name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select className={inputCls} style={inputStyle} value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {ASSET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className={inputCls} style={inputStyle} placeholder="Serial number" value={form.serialNumber}
          onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} />
        <select className={inputCls} style={inputStyle} value={form.site}
          onChange={(e) => setForm({ ...form, site: e.target.value })}>
          <option value="">Site</option>
          {data.company.sites.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={inputCls} style={inputStyle} value={form.project}
          onChange={(e) => setForm({ ...form, project: e.target.value })}>
          <option value="">Assigned project</option>
          {data.projects.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
        </select>
        <Field label="Purchase date">
          <input type="date" className={inputCls} style={inputStyle} value={form.purchaseDate}
            onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
        </Field>
        <Field label="Warranty expiry">
          <input type="date" className={inputCls} style={inputStyle} value={form.warrantyExpiry}
            onChange={(e) => setForm({ ...form, warrantyExpiry: e.target.value })} />
        </Field>
        <Field label="Calibration / inspection due">
          <input type="date" className={inputCls} style={inputStyle} value={form.calibrationDue}
            onChange={(e) => setForm({ ...form, calibrationDue: e.target.value })} />
        </Field>
        <select className={inputCls} style={inputStyle} value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {ASSET_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <Btn onClick={add}><Plus size={14} /> Add asset</Btn>
      </div>

      <table className="w-full border-collapse">
        <thead><tr className="border-b" style={{ borderColor: BORDER }}>
          <Th>Asset</Th><Th>Category</Th><Th>Serial</Th><Th>Site</Th><Th>Project</Th><Th>Calibration due</Th><Th>Status</Th><Th></Th>
        </tr></thead>
        <tbody>
          {data.assets.length === 0 && <EmptyRow colSpan={8} text="No assets registered yet." />}
          {data.assets.map((a) => {
            const days = daysUntil(a.calibrationDue);
            const dueSoon = days !== null && days <= 30;
            return (
              <tr key={a.id} className="border-b" style={{ borderColor: BORDER }}>
                <Td>{a.name}</Td><Td>{a.category}</Td><Td mono>{a.serialNumber || "—"}</Td>
                <Td>{a.site || "—"}</Td><Td>{a.project || "—"}</Td>
                <Td mono>
                  <span className="inline-flex items-center gap-1" style={dueSoon ? { color: "#B23B3B" } : undefined}>
                    {dueSoon && <AlertTriangle size={12} />}
                    {a.calibrationDue || "—"}
                  </span>
                </Td>
                <Td><span className="text-xs font-medium rounded-full px-2 py-0.5" style={{ background: "#EAF1F8", color: NAVY }}>{a.status}</span></Td>
                <Td><button onClick={() => remove(a.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </SectionCard>
  );
}

// ---------- App shell ----------
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "company", label: "Company setup", icon: Building2 },
  { id: "users", label: "Users & roles", icon: UserCog },
  { id: "finance", label: "Finance & accounting", icon: Wallet },
  { id: "hr", label: "HR & payroll", icon: ClipboardList },
  { id: "projects", label: "Project management", icon: FolderKanban },
  { id: "procurement", label: "Procurement & inventory", icon: Truck },
  { id: "assets", label: "Asset & equipment", icon: HardHat },
];

export default function NexonERP() {
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [data, setData] = useState(defaultData());
  const [tab, setTab] = useState("dashboard");
  const [saveState, setSaveState] = useState("idle"); // idle | saving | error

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          setData({ ...defaultData(), ...parsed });
        }
        setStatus("ready");
      } catch {
        setStatus("ready");
      }
    })();
  }, []);

  const update = async (next) => {
    setData(next);
    setSaveState("saving");
    try {
      const res = await window.storage.set(STORAGE_KEY, JSON.stringify(next));
      setSaveState(res ? "idle" : "error");
    } catch {
      setSaveState("error");
    }
  };

  if (status === "loading") {
    return (
      <div className="w-full rounded-xl border" style={{ borderColor: BORDER, background: PAGE_BG }}>
        <Spinner label="Loading Nexon ERP…" />
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl overflow-hidden border flex flex-col" style={{ borderColor: BORDER, background: PAGE_BG, minHeight: 560 }}>
      <div className="flex items-center justify-between px-6 py-4" style={{ background: NAVY }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md flex items-center justify-center font-bold text-sm" style={{ background: STEEL, color: "white" }}>N</div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">{data.company.name || "Nexon Engineering PLC"}</p>
            <p className="text-xs leading-tight" style={{ color: "#B7C6DC" }}>ERP — Phase 1: Core foundation</p>
          </div>
        </div>
        <div className="text-xs flex items-center gap-1.5" style={{ color: "#B7C6DC" }}>
          {saveState === "saving" && <><Loader2 className="animate-spin" size={12} /> Saving…</>}
          {saveState === "idle" && <><CheckCircle2 size={12} /> All changes saved</>}
          {saveState === "error" && <><AlertCircle size={12} /> Couldn't save — changes are local only</>}
        </div>
      </div>

      <div className="flex flex-1">
        <nav className="w-52 shrink-0 border-r bg-white" style={{ borderColor: BORDER }}>
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = tab === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className="w-full flex items-center gap-2.5 px-5 py-3 text-sm text-left border-l-2 transition"
                style={{
                  borderColor: active ? STEEL : "transparent",
                  background: active ? "#EAF1F8" : "white",
                  color: active ? NAVY : "#4A5568",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <Icon size={16} />
                {n.label}
              </button>
            );
          })}
        </nav>

        <div className="flex-1 p-6 overflow-auto">
          {tab === "dashboard" && <Dashboard data={data} />}
          {tab === "company" && <CompanySetup data={data} update={update} />}
          {tab === "users" && <UsersRoles data={data} update={update} />}
          {tab === "finance" && <Finance data={data} update={update} />}
          {tab === "hr" && <HR data={data} update={update} />}
          {tab === "projects" && <Projects data={data} update={update} />}
          {tab === "procurement" && <Procurement data={data} update={update} />}
          {tab === "assets" && <Assets data={data} update={update} />}
        </div>
      </div>
    </div>
  );
}

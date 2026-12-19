import { useEffect, useState, type FormEvent } from "react";
import { remember, supabase } from "../services/supabase";

type Row = Record<string, any>;
const values = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget) as any) as Record<
    string,
    any
  >;
};

export default function Admin() {
  const [state, setState] = useState<
    "loading" | "login" | "password" | "ready"
  >("loading");
  const [tab, setTab] = useState("Overview");
  const [msg, setMsg] = useState("");
  const [restaurant, setRestaurant] = useState("DineFlow");
  useEffect(() => {
    supabase
      .from("restaurant_settings")
      .select("restaurant_name")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => data && setRestaurant(data.restaurant_name));
  }, []);
  const [show, setShow] = useState(false);
  async function check() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setState("login");
    const { data: a } = await supabase
      .from("admin_users")
      .select("must_change_password")
      .eq("id", data.user.id)
      .maybeSingle();
    if (!a) {
      setMsg("This account is not an administrator. Log out first.");
      return setState("login");
    }
    setState(a.must_change_password ? "password" : "ready");
  }
  useEffect(() => {
    check();
  }, []);
  const logout = async () => {
    await supabase.auth.signOut();
    setMsg("");
    setState("login");
  };
  async function login(e: FormEvent<HTMLFormElement>) {
    const v = values(e);
    const name = v.username.trim().toLowerCase();
    remember(v.keep === "on");
    const { error } = await supabase.auth.signInWithPassword({
      email: name.includes("@") ? name : `${name}@dineflow.local`,
      password: v.password,
    });
    if (error) setMsg(error.message);
    else {
      setMsg("");
      check();
    }
  }
  async function change(e: FormEvent<HTMLFormElement>) {
    const v = values(e);
    if (v.password !== v.confirm) return setMsg("Passwords do not match.");
    const { error } = await supabase.functions.invoke("admin-password", {
      body: { password: v.password },
    });
    if (error)
      setMsg(
        (await (error as any).context?.json?.().catch(() => null))?.error ??
          error.message,
      );
    else {
      setMsg("");
      check();
    }
  }
  if (state === "loading") return <p>Loading…</p>;
  if (state === "login")
    return (
      <div
        className="fixed inset-0 z-50 flex overflow-y-auto bg-stone-950 bg-cover bg-center p-4"
        style={{
          backgroundImage:
            "linear-gradient(#0c0a0999,#0c0a09cc), url('/admin-bg.jpg')",
        }}
      >
        <form
          onSubmit={login}
          className="m-auto w-full max-w-md space-y-4 rounded-3xl border border-white/20 bg-stone-900/70 p-8 backdrop-blur"
        >
          <img
            src="/logo.png"
            alt={`${restaurant} logo`}
            className="mx-auto h-16 w-16 rounded-2xl object-contain"
          />
          <div className="text-center">
            <h1>{restaurant}</h1>
            <p className="tracking-[0.3em] text-stone-300">ADMIN PORTAL</p>
          </div>
          <label className="block text-sm font-bold">
            USERNAME
            <input
              name="username"
              className="field mt-1 !rounded-xl !p-3"
              placeholder="✉️ Enter your username"
              autoComplete="username"
              required
            />
          </label>
          <label className="block text-sm font-bold">
            PASSWORD
            <span className="relative mt-1 block">
              <input
                name="password"
                type={show ? "text" : "password"}
                className="field !rounded-xl !p-3 !pr-16"
                placeholder="🔒 Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-3 font-normal"
                onClick={() => setShow(!show)}
              >
                {show ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          <label className="block">
            <input type="checkbox" name="keep" defaultChecked /> Remember me
          </label>
          <p role="alert" className="text-orange-300">
            {msg}
          </p>
          <button className="btn w-full !rounded-xl !bg-gradient-to-r from-amber-500 to-orange-600 !py-3">
            Sign in to Dashboard →
          </button>
          {msg.includes("not an administrator") && (
            <button type="button" className="underline" onClick={logout}>
              Log out
            </button>
          )}
        </form>
      </div>
    );
  if (state !== "ready")
    return (
      <div
        className="fixed inset-0 z-50 flex overflow-y-auto bg-stone-950 bg-cover bg-center p-4"
        style={{
          backgroundImage:
            "linear-gradient(#0c0a0999,#0c0a09cc), url('/admin-bg.jpg')",
        }}
      >
        <form
          onSubmit={change}
          className="m-auto w-full max-w-sm space-y-3 rounded-2xl bg-stone-900/90 p-6"
        >
          <h1>Change your password</h1>
          <input
            name="password"
            type="password"
            className="field"
            placeholder="New password"
            required
          />
          <input
            name="confirm"
            type="password"
            className="field"
            placeholder="Confirm password"
            required
          />
          <p role="alert">{msg}</p>
          <button className="btn">Save</button>
          <button type="button" className="ml-4 underline" onClick={logout}>
            Log out
          </button>
        </form>
      </div>
    );
  return (
    <div className="min-h-screen">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-stone-950 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(#0c0a0999,#0c0a09cc), url('/admin-bg.jpg')",
        }}
      />
      <header className="relative mb-6 px-14 text-center">
        <img
          src="/logo.png"
          alt={`${restaurant} logo`}
          className="absolute left-2 top-0 h-14 w-14 rounded-2xl object-contain"
        />
        <p className="font-serif text-2xl font-bold sm:text-3xl">Welcome Ritik</p>
        <p className="text-xl text-orange-400">{restaurant}</p>
        <button
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          className="absolute right-2 top-0 flex h-12 w-12 items-center justify-center rounded-full border border-orange-500/40 bg-black/40 text-2xl transition hover:bg-orange-600/30"
        >
          🚪
        </button>
      </header>
      <div className="flex flex-col gap-4 md:flex-row">
        <aside className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:w-52 md:shrink-0 md:flex-col md:overflow-visible md:px-0 md:pb-0">
          {[
            ["Overview", "📊"],
            ["Payments", "💳"],
            ["Orders", "🧾"],
            ["Kitchen", "👨‍🍳"],
            ["Floor", "🗺️"],
            ["Tracking", "📡"],
            ["Add", "➕"],
            ["Bookings", "📅"],
            ["Customers", "👥"],
          ].map(([t, icon]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-current={tab === t ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl border px-4 py-3 text-left font-semibold backdrop-blur transition ${
                tab === t
                  ? "border-orange-400 bg-orange-500 text-stone-950 shadow-lg shadow-orange-500/30"
                  : "border-white/10 bg-stone-900/70 hover:translate-x-1 hover:border-orange-400/60 hover:bg-stone-800"
              }`}
            >
              <span className="text-xl" aria-hidden="true">
                {icon}
              </span>
              {t}
            </button>
          ))}
        </aside>
        <section className="min-w-0 grow">
          <h1 className="mb-4">{tab}</h1>
          {tab === "Overview" ? (
            <Overview />
          ) : tab === "Payments" ? (
            <Payments />
          ) : tab === "Orders" ? (
            <Orders />
          ) : tab === "Kitchen" ? (
            <Kitchen />
          ) : tab === "Floor" ? (
            <Floor />
          ) : tab === "Tracking" ? (
            <Tracking />
          ) : tab === "Add" ? (
            <AddMenu />
          ) : tab === "Bookings" ? (
            <Bookings />
          ) : (
            <Customers />
          )}
        </section>
      </div>
    </div>
  );
}

function useRows(table: string, select: string, order: string) {
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState("");
  const load = async () => {
    const { data, error } = await supabase
      .from(table)
      .select(select)
      .order(order);
    setRows((data as unknown as Row[]) ?? []);
    if (error) setMsg(error.message);
  };
  useEffect(() => {
    load();
  }, []);
  const run = async (q: PromiseLike<{ error: any }>) => {
    const { error } = await q;
    setMsg(
      !error
        ? "Saved."
        : error.code === "23503"
          ? "This has booking history. Disable it instead."
          : error.message,
    );
    load();
  };
  return { rows, msg, setMsg, run, load };
}

function CountUp({ value }: { value: string | number }) {
  const text = String(value);
  const target = parseFloat(text.replace(/[^0-9.]/g, ""));
  const prefix = text.startsWith("₹") ? "₹" : "";
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (
      !isFinite(target) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setShown(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      setShown(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  if (!isFinite(target)) return <>{text}</>;
  return (
    <>
      {prefix}
      {Number.isInteger(target)
        ? Math.round(shown)
        : shown.toFixed(2).replace(/\.?0+$/, "")}
    </>
  );
}

type Detail = { date: string; main: string; sub: string };

const dayOf = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    : "";

function Overview() {
  const [data, setData] = useState<{
    customers: Row[];
    tables: Row[];
    bookings: Row[];
    orders: Row[];
    pays: Row[];
  } | null>(null);
  const [date, setDate] = useState("");
  const [open, setOpen] = useState("");
  const today = dayOf(new Date().toISOString());
  const icons: Record<string, string> = {
    Customers: "👥",
    Tables: "🪑",
    "Disabled tables": "🚫",
    Reservations: "📅",
    "Food orders": "🧾",
    Lunch: "🍽️",
    Dinner: "🛎️",
    Cancelled: "❌",
    Revenue: "📈",
  };

  useEffect(() => {
    Promise.all([
      supabase.from("profiles").select("*").eq("role", "customer"),
      supabase.from("restaurant_tables").select("*").order("table_number"),
      supabase
        .from("table_bookings")
        .select(
          "*, profiles(full_name,email,phone), restaurant_tables(table_number)",
        )
        .in("booking_status", ["confirmed", "completed", "cancelled"])
        .order("booking_date", { ascending: false }),
      supabase
        .from("food_orders")
        .select("*, profiles(full_name,phone)")
        .order("created_at", { ascending: false }),
      supabase
        .from("payments")
        .select("*, profiles(full_name,phone)")
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false }),
    ]).then(([c, t, b, o, p]) =>
      setData({
        customers: c.data ?? [],
        tables: t.data ?? [],
        bookings: b.data ?? [],
        orders: o.data ?? [],
        pays: p.data ?? [],
      }),
    );
  }, []);

  if (!data)
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, k) => (
          <div key={k} className="h-28 animate-pulse rounded-2xl bg-stone-800/70" />
        ))}
      </div>
    );

  const inDate = (d: string) => !date || d === date;
  const customers = data.customers.filter((x) => inDate(dayOf(x.created_at)));
  const tables = data.tables;
  const bookings = data.bookings.filter((x) => inDate(x.booking_date));
  const live = bookings.filter((x) => x.booking_status !== "cancelled");
  const lunch = live.filter((x) => x.session_type === "lunch");
  const dinner = live.filter((x) => x.session_type === "dinner");
  const cancelled = bookings.filter((x) => x.booking_status === "cancelled");
  const orders = data.orders.filter((x) => inDate(dayOf(x.created_at)));
  const pays = data.pays.filter((x) => inDate(dayOf(x.created_at)));

  const sumOf = (r: Row[]) => r.reduce((t, x) => t + Number(x.amount), 0);
  const thisMonth = today.slice(0, 7);
  const thisYear = today.slice(0, 4);
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthTotal = sumOf(data.pays.filter((x) => dayOf(x.created_at).startsWith(thisMonth)));
  const yearTotal = sumOf(data.pays.filter((x) => dayOf(x.created_at).startsWith(thisYear)));
  const monthly = monthNames
    .slice(0, Number(thisMonth.slice(5, 7)))
    .map((n, i) => [n, sumOf(data.pays.filter((x) => dayOf(x.created_at).startsWith(`${thisYear}-${String(i + 1).padStart(2, "0")}`)))] as [string, number]);

  const booking = (x: Row): Detail => ({
    date: x.booking_date,
    main: `Table ${x.restaurant_tables?.table_number ?? "-"} · ${x.profiles?.full_name ?? "Unknown"}`,
    sub: `${x.start_time?.slice(0, 5) ?? ""} · ${x.session_type} · ${x.guest_count} guests · ${x.profiles?.phone ?? ""} · ${x.booking_status} · ₹${x.amount_paid ?? 0}`,
  });
  const table = (x: Row): Detail => ({
    date: "",
    main: `Table ${x.table_number}`,
    sub: `${x.seating_capacity} seats · ${x.table_type} · ${x.is_active ? "active" : "disabled"}`,
  });

  const stats: [string, string | number][] = [
    ["Customers", customers.length],
    ["Tables", tables.length],
    ["Disabled tables", tables.filter((x) => !x.is_active).length],
    ["Reservations", live.length],
    ["Food orders", orders.length],
    ["Lunch", lunch.length],
    ["Dinner", dinner.length],
    ["Cancelled", cancelled.length],
    ["Revenue", `₹${pays.reduce((s, x) => s + Number(x.amount), 0)}`],
  ];

  const details: Record<string, Detail[]> = {
    Customers: customers.map((x) => ({
      date: dayOf(x.created_at),
      main: x.full_name,
      sub: `${x.phone ?? ""} · ${x.email ?? ""}`,
    })),
    Tables: tables.map(table),
    "Disabled tables": tables.filter((x) => !x.is_active).map(table),
    Reservations: live.map(booking),
    "Food orders": orders.map((x) => ({
      date: dayOf(x.created_at),
      main: `${x.order_reference} · ${x.profiles?.full_name ?? "Unknown"}`,
      sub: `₹${x.total_amount} · ${x.order_status} · ${x.payment_status} · ${x.profiles?.phone ?? ""}`,
    })),
    Lunch: lunch.map(booking),
    Dinner: dinner.map(booking),
    Cancelled: cancelled.map(booking),
    Revenue: pays.map((x) => ({
      date: dayOf(x.created_at),
      main: `₹${x.amount} · ${x.profiles?.full_name ?? "Unknown"}`,
      sub: `${x.profiles?.phone ?? ""} · ${x.booking_id ? "table" : "food"} · UTR ${x.upi_reference ?? "-"}`,
    })),
  };

  const list = details[open] ?? [];
  const groups = list.reduce<Record<string, Detail[]>>((g, d) => {
    (g[d.date] ||= []).push(d);
    return g;
  }, {});
  const days = Object.keys(groups).sort().reverse();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="date"
          className="field !w-auto"
          aria-label="Filter by date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button
          type="button"
          className={date === today ? "btn" : "card"}
          onClick={() => setDate(today)}
        >
          Today
        </button>
        <button
          type="button"
          className={!date ? "btn" : "card"}
          onClick={() => setDate("")}
        >
          All dates
        </button>
        <span className="text-sm text-stone-300">
          Showing: {date || "all dates"} (tables are not date-based)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(([l, n]) => (
          <button
            key={l}
            type="button"
            onClick={() => setOpen(open === l ? "" : l)}
            aria-pressed={open === l}
            className={`flex items-center justify-between rounded-2xl border p-5 text-left backdrop-blur transition hover:scale-[1.02] ${
              open === l ? "border-orange-400" : "border-white/10"
            }`}
            style={{
              background:
                "linear-gradient(135deg, rgba(41,37,36,0.92) 55%, rgba(234,88,12,0.35))",
              boxShadow:
                "inset 0 -2px 0 rgba(249,115,22,0.85), 0 8px 20px rgba(0,0,0,0.4)",
            }}
          >
            <div>
              <p className="text-3xl font-bold"><CountUp value={n} /></p>
              <p className="text-stone-200">{l}</p>
            </div>
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-orange-500/40 bg-black/40 text-2xl">
              {icons[l]}
            </span>
          </button>
        ))}
      </div>

      {open && (
        <div className="mt-6 rounded-2xl border border-orange-500/40 bg-stone-900/80 p-4 backdrop-blur">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold text-orange-400">
              {open} ({list.length})
            </h2>
            <button
              type="button"
              onClick={() => setOpen("")}
              aria-label="Close details"
              className="rounded-full border border-white/20 px-3 py-1"
            >
              ✕
            </button>
          </div>
          {open === "Revenue" && (
            <div className="mb-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="card border-orange-500/40">
                  <p className="text-sm text-stone-300">This month ({monthNames[Number(thisMonth.slice(5, 7)) - 1]} {thisYear})</p>
                  <p className="text-3xl font-bold text-orange-400">₹{monthTotal}</p>
                </div>
                <div className="card border-orange-500/40">
                  <p className="text-sm text-stone-300">This year ({thisYear})</p>
                  <p className="text-3xl font-bold text-orange-400">₹{yearTotal}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {monthly.map(([n, v]) => (
                  <div key={n} className="card !p-2 text-center">
                    <p className="text-sm text-stone-300">{n}</p>
                    <p className="font-bold">₹{v}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-sm text-stone-400">Month and year totals ignore the date filter above.</p>
            </div>
          )}
          {!list.length && <p>Nothing to show.</p>}
          {days.map((d) => (
            <div key={d || "all"} className="mb-3">
              <p className="mb-1 font-bold text-orange-300">
                {d || "All"} ({groups[d].length})
              </p>
              {groups[d].map((x, i) => (
                <div key={i} className="card mb-2">
                  <p className="font-bold">{x.main}</p>
                  <p className="text-sm text-stone-300">{x.sub}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function AddMenu() {
  const [pick, setPick] = useState<"" | "food" | "table">("");
  if (pick)
    return (
      <>
        <button className="mb-3 underline" onClick={() => setPick("")}>
          ← Back
        </button>
        {pick === "food" ? <Food /> : <Tables />}
      </>
    );
  return (
    <>
      <p className="mb-3 text-lg">What do you want to add?</p>
      <div className="grid max-w-xl gap-3 sm:grid-cols-2">
        <button
          className="card py-8 text-xl font-bold hover:border-orange-400"
          onClick={() => setPick("food")}
        >
          🍽️ Food
        </button>
        <button
          className="card py-8 text-xl font-bold hover:border-orange-400"
          onClick={() => setPick("table")}
        >
          🪑 Table
        </button>
      </div>
    </>
  );
}

function Food() {
  const { rows, msg, setMsg, run } = useRows("food_items", "*", "name");
  const cats = useRows("food_categories", "*", "category_name").rows;
  const [edit, setEdit] = useState<Row | null>(null);
  async function save(e: FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const { image, ...v } = values(e);
    if (image.size) {
      const path = `${crypto.randomUUID()}.${image.name.split(".").pop()}`;
      const { error } = await supabase.storage
        .from("food-images")
        .upload(path, image);
      if (error) return setMsg(error.message);
      v.image_url = supabase.storage
        .from("food-images")
        .getPublicUrl(path).data.publicUrl;
    }
    await run(
      edit
        ? supabase.from("food_items").update(v).eq("id", edit.id)
        : supabase.from("food_items").insert(v),
    );
    setEdit(null);
    form.reset();
  }
  return (
    <>
      <form
        key={`${edit?.id}-${cats.length}`}
        onSubmit={save}
        className="card grid gap-2 sm:grid-cols-2"
      >
        <input
          name="name"
          className="field"
          placeholder="Dish name"
          defaultValue={edit?.name}
          required
        />
        <input
          name="price"
          type="number"
          min="1"
          step="0.01"
          className="field"
          placeholder="Price ₹"
          defaultValue={edit?.price}
          required
        />
        <select
          name="category_id"
          className="field"
          defaultValue={edit?.category_id}
          required
        >
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.category_name}
            </option>
          ))}
        </select>
        <input
          name="image"
          type="file"
          accept="image/*"
          className="field"
          aria-label="Dish photo"
        />
        <input
          name="description"
          className="field sm:col-span-2"
          placeholder="Description"
          defaultValue={edit?.description}
        />
        <button className="btn">{edit ? "Update dish" : "Add dish"}</button>
        {edit && (
          <button type="button" onClick={() => setEdit(null)}>
            Cancel
          </button>
        )}
      </form>
      <p role="status" className="my-2">
        {msg}
      </p>
      {rows.map((f) => (
        <div key={f.id} className="card mb-2 flex flex-wrap gap-3">
          <span className="mr-auto">
            {f.name}, ₹{f.price}
            {!f.availability && " (unavailable)"}
          </span>
          <button onClick={() => setEdit(f)}>Edit</button>
          <button
            onClick={() =>
              run(
                supabase
                  .from("food_items")
                  .update({ availability: !f.availability })
                  .eq("id", f.id),
              )
            }
          >
            {f.availability ? "Disable" : "Enable"}
          </button>
          <button
            onClick={() =>
              confirm(`Delete ${f.name}?`) &&
              run(supabase.from("food_items").delete().eq("id", f.id))
            }
          >
            Delete
          </button>
        </div>
      ))}
    </>
  );
}

function Tables() {
  const { rows, msg, run } = useRows("restaurant_tables", "*", "table_number");
  const save = (id?: string) => (e: FormEvent<HTMLFormElement>) => {
    const v = values(e);
    run(
      id
        ? supabase.from("restaurant_tables").update(v).eq("id", id)
        : supabase.from("restaurant_tables").insert(v),
    );
  };
  return (
    <>
      <p role="status">{msg}</p>
      {[...rows, { id: "" }].map((t: Row) => (
        <form
          key={t.id + t.seating_capacity + t.table_type}
          onSubmit={save(t.id)}
          className="card mb-2 flex flex-wrap items-center gap-2"
        >
          <input
            name="table_number"
            type="number"
            min="1"
            className="field !w-24"
            placeholder="No."
            aria-label="Table number"
            defaultValue={t.table_number}
            required
          />
          <input
            name="seating_capacity"
            type="number"
            min="1"
            className="field !w-24"
            placeholder="Seats"
            aria-label="Seats"
            defaultValue={t.seating_capacity}
            required
          />
          <input
            name="table_type"
            className="field !w-32"
            placeholder="Type"
            aria-label="Type"
            defaultValue={t.table_type ?? "standard"}
            required
          />
          <button className="btn">{t.id ? "Save" : "Add table"}</button>
          {t.id && (
            <>
              <button
                type="button"
                onClick={() =>
                  run(
                    supabase
                      .from("restaurant_tables")
                      .update({ is_active: !t.is_active })
                      .eq("id", t.id),
                  )
                }
              >
                {t.is_active ? "Disable" : "Enable"}
              </button>
              <button
                type="button"
                onClick={() =>
                  confirm(`Delete table ${t.table_number}?`) &&
                  run(
                    supabase.from("restaurant_tables").delete().eq("id", t.id),
                  )
                }
              >
                Delete
              </button>
            </>
          )}
        </form>
      ))}
    </>
  );
}

function Bookings() {
  const { rows, msg, run } = useRows(
    "table_bookings",
    "*, profiles(full_name,email,phone), restaurant_tables(table_number)",
    "booking_date",
  );
  const today = dayOf(new Date().toISOString());
  const [scope, setScope] = useState<"today" | "upcoming" | "past" | "all">(
    "today",
  );
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [session, setSession] = useState("");
  const inScope = (b: Row, sc: string) =>
    sc === "all" ||
    (sc === "today"
      ? b.booking_date === today
      : sc === "upcoming"
        ? b.booking_date > today
        : b.booking_date < today);
  const count = (sc: string) => rows.filter((b) => inScope(b, sc)).length;
  const shown = rows
    .filter(
      (b) =>
        inScope(b, scope) &&
        (!date || b.booking_date === date) &&
        (!status || b.booking_status === status) &&
        (!session || b.session_type === session),
    )
    .sort((x, y) =>
      scope === "past"
        ? `${y.booking_date}${y.start_time}`.localeCompare(`${x.booking_date}${x.start_time}`)
        : `${x.booking_date}${x.start_time}`.localeCompare(`${y.booking_date}${y.start_time}`),
    );
  const groups = shown.reduce<Record<string, Row[]>>((g, b) => {
    (g[b.booking_date] ||= []).push(b);
    return g;
  }, {});
  const days = Object.keys(groups);
  const chip: Record<string, string> = {
    confirmed: "bg-green-600 text-white",
    completed: "bg-blue-600 text-white",
    pending: "bg-yellow-500 text-black",
    cancelled: "bg-red-600 text-white",
    expired: "bg-stone-600 text-white",
  };
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-2">
        {(
          [
            ["today", "📍 Today"],
            ["upcoming", "⏭️ Upcoming"],
            ["past", "🕘 Past"],
            ["all", "All"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            className={scope === k ? "btn" : "card"}
            onClick={() => setScope(k)}
          >
            {l} ({count(k)})
          </button>
        ))}
      </div>
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <input
          type="date"
          className="field"
          aria-label="Date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <select
          className="field"
          value={session}
          onChange={(e) => setSession(e.target.value)}
        >
          <option value="">All sessions</option>
          <option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option>
        </select>
        <select
          className="field"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {["confirmed", "pending", "cancelled", "expired", "completed"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
      </div>
      <p role="status">{msg || (!shown.length && "No reservations here.")}</p>
      {days.map((d) => (
        <div key={d} className="mb-4">
          <p className="mb-2 text-lg font-bold text-orange-300">
            {d === today ? `Today (${d})` : d} · {groups[d].length}
          </p>
          {groups[d].map((b) => (
            <div key={b.id} className="card mb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <b>{b.booking_reference}</b>: Table{" "}
                  {b.restaurant_tables?.table_number}, {b.start_time?.slice(0, 5)}{" "}
                  · {b.session_type} · {b.guest_count} guests
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold ${chip[b.booking_status] ?? "bg-stone-600"}`}
                >
                  {b.booking_status}
                </span>
              </div>
              <p>
                {b.profiles?.full_name}, {b.profiles?.phone}, {b.profiles?.email}
              </p>
              <p className="text-sm text-stone-300">
                {b.payment_status}, ₹{b.amount_paid}
              </p>
              {b.booking_status === "confirmed" && (
                <button
                  className="btn mt-2"
                  onClick={() =>
                    run(
                      supabase
                        .from("table_bookings")
                        .update({ booking_status: "completed" })
                        .eq("id", b.id),
                    )
                  }
                >
                  ✅ Mark completed (guest seated)
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function Customers() {
  const { rows, msg, setMsg, load } = useRows("profiles", "*", "full_name");
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Row | null>(null);
  const [del, setDel] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const when = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";
  async function save(e: FormEvent<HTMLFormElement>) {
    const v = values(e);
    if (!edit) return;
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: v.full_name.trim(),
        phone: v.phone.trim(),
        email: v.email.trim(),
      })
      .eq("id", edit.id);
    setBusy(false);
    setMsg(error ? error.message : "Customer updated.");
    if (!error) setEdit(null);
    load();
  }
  async function remove() {
    if (!del) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_delete_customer", {
      p_id: del.id,
    });
    setBusy(false);
    setMsg(error ? error.message : "Customer deleted.");
    setDel(null);
    load();
  }
  const list = rows.filter(
    (c) =>
      c.role === "customer" &&
      `${c.full_name} ${c.email} ${c.phone} ${c.id}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <input
        className="field mb-3"
        placeholder="Search name, email, phone or ID"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <p role="status">{msg || (!list.length && "No customers.")}</p>
      <div className="space-y-2">
        {list.map((c) => (
          <div
            key={c.id}
            className="card flex flex-wrap items-center gap-x-6 gap-y-1 !py-3"
          >
            <span className="font-bold">{c.full_name}</span>
            <span className="break-all text-sm text-stone-300">🆔 {c.id}</span>
            <span>📞 {c.phone || "-"}</span>
            <span className="break-all">✉️ {c.email || "-"}</span>
            {c.created_at && (
              <span className="text-sm text-stone-300">
                📅 {when(c.created_at)}
              </span>
            )}
            <span className="ml-auto flex gap-2">
              <button className="btn" onClick={() => setEdit(c)}>
                ✏️ Edit
              </button>
              <button
                className="!bg-red-700 rounded-lg px-4 py-2"
                onClick={() => setDel(c)}
              >
                🗑️ Delete
              </button>
            </span>
          </div>
        ))}
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/70 p-4">
          <form
            key={edit.id}
            onSubmit={save}
            className="card m-auto w-full max-w-sm space-y-3"
          >
            <h2>Edit customer</h2>
            <p className="break-all text-sm text-stone-300">ID: {edit.id}</p>
            <label className="block text-sm">
              Name
              <input
                name="full_name"
                className="field mt-1"
                defaultValue={edit.full_name}
                required
              />
            </label>
            <label className="block text-sm">
              Phone
              <input
                name="phone"
                className="field mt-1"
                defaultValue={edit.phone}
                required
              />
            </label>
            <label className="block text-sm">
              Email
              <input
                name="email"
                type="email"
                className="field mt-1"
                defaultValue={edit.email}
                required
              />
            </label>
            <p className="text-xs text-stone-400">
              Changing the email here updates the saved profile only, not the
              customer's login email.
            </p>
            <button className="btn w-full" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              className="underline"
              onClick={() => setEdit(null)}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {del && (
        <div
          className="fixed inset-0 z-50 flex overflow-y-auto bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="card m-auto w-full max-w-sm space-y-3 border-red-500">
            <h2 className="text-red-400">Delete this customer?</h2>
            <p>Are you sure you want to delete this customer?</p>
            <div className="rounded-lg bg-black/40 p-3">
              <p className="font-bold">{del.full_name}</p>
              <p className="text-sm">{del.phone}</p>
              <p className="break-all text-sm">{del.email}</p>
            </div>
            <p className="text-sm text-stone-300">
              Their bookings, orders and payment records will be deleted too.
              This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                className="card flex-1"
                onClick={() => setDel(null)}
              >
                No, keep
              </button>
              <button
                type="button"
                className="!bg-red-700 flex-1 rounded-lg px-4 py-2 font-bold"
                disabled={busy}
                onClick={remove}
              >
                {busy ? "Deleting…" : "Yes, delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Payments() {
  const pays = useRows(
    "payments",
    "*, profiles(full_name,phone)",
    "created_at",
  );
  const refunds = useRows(
    "refunds",
    "*, payments(profiles(full_name,phone))",
    "created_at",
  );
  const [view, setView] = useState<"pending" | "done">("pending");
  const waiting = pays.rows.filter(
    (p) => p.payment_status === "pending" && p.upi_reference,
  );
  const paid = pays.rows.filter((p) => p.payment_status === "paid").reverse();
  const due = refunds.rows.filter((r) => r.refund_status === "pending");
  const sent = refunds.rows
    .filter((r) => r.refund_status === "completed")
    .reverse();
  const when = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={view === "pending" ? "btn" : "card"}
          onClick={() => setView("pending")}
        >
          ⏳ Pending ({waiting.length + due.length})
        </button>
        <button
          type="button"
          className={view === "done" ? "btn !bg-green-600" : "card"}
          onClick={() => setView("done")}
        >
          ✅ Completed ({paid.length + sent.length})
        </button>
      </div>
      <p role="status">{pays.msg || refunds.msg}</p>

      {view === "pending" && (
        <>
          <p className="mb-2">Check your bank before approving.</p>
          {!waiting.length && <p>No payments waiting.</p>}
          {waiting.map((p) => (
            <div key={p.id} className="card mb-2 flex flex-wrap items-center gap-3">
              <span className="mr-auto">
                ₹{p.amount}, UTR {p.upi_reference}
                <br />
                {p.profiles.full_name}, {p.profiles.phone} (
                {p.booking_id ? "table" : "food"})
                <br />
                <span className="text-sm text-stone-300">
                  🕒 {when(p.created_at)}
                </span>
              </span>
              <button
                className="btn"
                onClick={() =>
                  pays.run(
                    supabase
                      .from("payments")
                      .update({ payment_status: "paid" })
                      .eq("id", p.id),
                  )
                }
              >
                Approve
              </button>
              <button
                onClick={() =>
                  confirm("Reject this payment?") &&
                  pays.run(
                    supabase
                      .from("payments")
                      .update({ payment_status: "failed" })
                      .eq("id", p.id),
                  )
                }
              >
                Reject
              </button>
            </div>
          ))}
          <h2>Refunds to send</h2>
          {!due.length && <p>No refunds due.</p>}
          {due.map((r) => (
            <div key={r.id} className="card mb-2 flex flex-wrap gap-3">
              <span className="mr-auto">
                ₹{r.refund_amount} to {r.payments.profiles.full_name},{" "}
                {r.payments.profiles.phone}
              </span>
              <button
                className="btn"
                onClick={() =>
                  confirm("Have you sent this money?") &&
                  refunds.run(
                    supabase
                      .from("refunds")
                      .update({ refund_status: "completed" })
                      .eq("id", r.id),
                  )
                }
              >
                Mark sent
              </button>
            </div>
          ))}
        </>
      )}

      {view === "done" && (
        <>
          <h2>Payments received</h2>
          {!paid.length && <p>No completed payments yet.</p>}
          {paid.map((p) => (
            <div key={p.id} className="card mb-2 border-green-500/50">
              <b className="text-green-400">✅ ₹{p.amount}</b>, UTR{" "}
              {p.upi_reference ?? "-"}
              <p>
                {p.profiles?.full_name}, {p.profiles?.phone} (
                {p.booking_id ? "table" : "food"})
              </p>
              <p className="text-sm text-stone-300">🕒 {when(p.created_at)}</p>
            </div>
          ))}
          <h2>Refunds sent</h2>
          {!sent.length && <p>No refunds sent yet.</p>}
          {sent.map((r) => (
            <div key={r.id} className="card mb-2 border-green-500/50">
              ₹{r.refund_amount} to {r.payments?.profiles?.full_name},{" "}
              {r.payments?.profiles?.phone}
              <p className="text-sm text-stone-300">🕒 {when(r.created_at)}</p>
            </div>
          ))}
        </>
      )}
    </>
  );
}

function Kitchen() {
  const { rows, msg, run, load } = useRows(
    "food_orders",
    "*, profiles(full_name,phone), restaurant_tables(table_number), food_order_items(food_name,quantity)",
    "created_at",
  );
  const [date, setDate] = useState("");
  const [view, setView] = useState<"active" | "done">("active");
  useEffect(() => {
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);
  const set = (id: string, order_status: string) =>
    run(supabase.from("food_orders").update({ order_status }).eq("id", id));
  const dayOf = (iso: string) =>
    new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    });
  const today = dayOf(new Date().toISOString());
  const inDate = (o: Row) => !date || dayOf(o.created_at) === date;
  const tableOrders = rows.filter((o) => !!o.table_id && inDate(o));
  const activeAll = tableOrders.filter(
    (o) => !["served", "cancelled"].includes(o.order_status),
  );
  const doneAll = tableOrders.filter((o) => o.order_status === "served");
  const shown = view === "done" ? doneAll : activeAll;
  const groups = shown.reduce<Record<string, Row[]>>((g, o) => {
    (g[dayOf(o.created_at)] ||= []).push(o);
    return g;
  }, {});
  const days = Object.keys(groups).sort().reverse();
  const next: Record<string, [string, string]> = {
    pending: ["confirmed", "Accept"],
    confirmed: ["preparing", "Start cooking"],
    preparing: ["ready", "Mark ready"],
    ready: ["served", "Done ✓"],
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="date"
          className="field !w-auto"
          aria-label="Filter by date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button
          type="button"
          className={date === today ? "btn" : "card"}
          onClick={() => setDate(today)}
        >
          Today
        </button>
        <button
          type="button"
          className={!date ? "btn" : "card"}
          onClick={() => setDate("")}
        >
          All dates
        </button>
        <span className="mx-1 h-6 w-px bg-white/20" aria-hidden="true" />
        <button
          type="button"
          className={view === "active" ? "btn" : "card"}
          onClick={() => setView("active")}
        >
          🔥 Active ({activeAll.length})
        </button>
        <button
          type="button"
          className={view === "done" ? "btn !bg-green-600" : "card"}
          onClick={() => setView("done")}
        >
          ✅ Completed ({doneAll.length})
        </button>
      </div>
      <p role="status">
        {msg ||
          (!shown.length &&
            (view === "done" ? "No completed orders." : "No active orders."))}
      </p>
      {days.map((d) => (
        <div key={d} className="mb-5">
          <p className="mb-2 text-lg font-bold text-orange-300">
            {d === today ? `Today (${d})` : d} · {groups[d].length}{" "}
            {groups[d].length === 1 ? "order" : "orders"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups[d].map((o) => (
              <div
                key={o.id}
                className={`card ${view === "done" ? "border-green-500/50" : "border-orange-500/40"}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-2xl font-bold text-orange-400">
                    {o.restaurant_tables?.table_number
                      ? `Table ${o.restaurant_tables.table_number}`
                      : "No table"}
                  </span>
                  <span className="rounded-full bg-black/40 px-3 py-1 text-sm">
                    {view === "done" ? "✅ completed" : o.order_status}
                  </span>
                </div>
                <p className="mb-2 text-sm text-stone-300">
                  🕒 {dayOf(o.created_at)} · {timeOf(o.created_at)}
                </p>
                <ul className="mb-2 list-disc pl-5">
                  {o.food_order_items.map((i: Row, k: number) => (
                    <li key={k}>
                      {i.quantity} × {i.food_name}
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-stone-300">
                  {o.profiles?.full_name}, {o.profiles?.phone}
                </p>
                <button
                  type="button"
                  className="mt-2 w-full text-sm underline"
                  onClick={() => printKot(o)}
                >
                  🖨️ Print KOT
                </button>
                {view === "active" && next[o.order_status] && (
                  <button
                    className="btn mt-3 w-full"
                    onClick={() => set(o.id, next[o.order_status][0])}
                  >
                    {next[o.order_status][1]}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function printKot(o: Row) {
  const w = window.open("", "_blank", "width=380,height=600");
  if (!w) {
    alert("Allow pop-ups to print the KOT.");
    return;
  }
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  const esc = (t: unknown) => String(t ?? "").replace(/[&<>"]/g, (c) => map[c]);
  const when = new Date(o.created_at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const place = o.restaurant_tables?.table_number
    ? `TABLE ${o.restaurant_tables.table_number}`
    : "DELIVERY";
  const lines = (o.food_order_items ?? [])
    .map(
      (i: Row) =>
        `<tr><td class="q">${esc(i.quantity)} x</td><td>${esc(i.food_name)}</td></tr>`,
    )
    .join("");
  w.document.write(
    `<!doctype html><html><head><title>KOT ${esc(o.order_reference)}</title><style>body{font-family:monospace;width:300px;margin:8px auto;color:#000}h1{font-size:18px;text-align:center;margin:4px 0}h2{font-size:26px;text-align:center;margin:8px 0;border:2px solid #000;padding:6px}table{width:100%;font-size:18px}.q{width:60px;font-weight:bold}hr{border:0;border-top:1px dashed #000}p{margin:2px 0;font-size:13px}</style></head><body><h1>KITCHEN ORDER TICKET</h1><hr><p>KOT: ${esc(o.order_reference)}</p><p>${esc(when)}</p><h2>${esc(place)}</h2><hr><table>${lines}</table><hr><p>${esc(o.profiles?.full_name)} ${esc(o.profiles?.phone)}</p></body></html>`,
  );
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
}

function Floor() {
  const tables = useRows("restaurant_tables", "*", "table_number");
  const bookings = useRows(
    "table_bookings",
    "*, profiles(full_name,phone)",
    "start_time",
  );
  const orders = useRows(
    "food_orders",
    "*, profiles(full_name,phone), food_order_items(food_name,quantity)",
    "created_at",
  );
  const [pick, setPick] = useState("");
  useEffect(() => {
    const t = setInterval(() => {
      tables.load();
      bookings.load();
      orders.load();
    }, 15000);
    return () => clearInterval(t);
  }, []);
  const today = dayOf(new Date().toISOString());
  const todays = bookings.rows.filter(
    (b) => b.booking_date === today && b.booking_status === "confirmed",
  );
  const active = orders.rows.filter(
    (o) => o.table_id && !["served", "cancelled"].includes(o.order_status),
  );
  const state = (t: Row) =>
    !t.is_active
      ? "off"
      : active.some((o) => o.table_id === t.id)
        ? "busy"
        : todays.some((b) => b.table_id === t.id)
          ? "reserved"
          : "free";
  const look: Record<string, string> = {
    free: "border-green-500/60 bg-green-900/30",
    reserved: "border-yellow-400/70 bg-yellow-900/30",
    busy: "border-red-500/70 bg-red-900/30",
    off: "border-stone-600 bg-stone-800/60 opacity-60",
  };
  const label: Record<string, string> = {
    free: "🟢 Free",
    reserved: "🟡 Reserved today",
    busy: "🔴 Occupied",
    off: "⚫ Disabled",
  };
  const areas = [...new Set(tables.rows.map((t) => t.area || "Main Hall"))];
  const count = (k: string) => tables.rows.filter((t) => state(t) === k).length;
  const sel = tables.rows.find((t) => t.id === pick);
  return (
    <>
      <p role="status">{tables.msg || bookings.msg || orders.msg}</p>
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        {Object.keys(label).map((k) => (
          <span key={k} className="rounded-full bg-black/40 px-3 py-1">
            {label[k]} · {count(k)}
          </span>
        ))}
      </div>
      {areas.map((area) => (
        <div key={area} className="mb-5">
          <p className="mb-2 text-lg font-bold text-orange-300">{area}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {tables.rows
              .filter((t) => (t.area || "Main Hall") === area)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPick(pick === t.id ? "" : t.id)}
                  className={`rounded-2xl border-2 p-3 text-center transition hover:-translate-y-1 ${look[state(t)]} ${pick === t.id ? "ring-2 ring-orange-400" : ""}`}
                >
                  <p className="text-2xl font-bold">🪑 {t.table_number}</p>
                  <p className="text-sm">{t.seating_capacity} seats</p>
                  <p className="text-xs">{label[state(t)]}</p>
                </button>
              ))}
          </div>
        </div>
      ))}
      {sel && (
        <div className="card border-orange-500/40">
          <h2 className="!mt-0">
            Table {sel.table_number} · {sel.seating_capacity} seats ·{" "}
            {sel.table_type}
          </h2>
          <p className="mb-2">{label[state(sel)]}</p>
          {active
            .filter((o) => o.table_id === sel.id)
            .map((o) => (
              <div key={o.id} className="mb-2 rounded-lg bg-black/30 p-3">
                <b>{o.order_reference}</b> · {o.order_status}
                <p>
                  {o.food_order_items
                    .map((i: Row) => `${i.quantity} × ${i.food_name}`)
                    .join(", ")}
                </p>
                <p className="text-sm text-stone-300">
                  {o.profiles?.full_name}, {o.profiles?.phone}
                </p>
              </div>
            ))}
          {todays
            .filter((b) => b.table_id === sel.id)
            .map((b) => (
              <div key={b.id} className="mb-2 rounded-lg bg-black/30 p-3">
                📅 {b.start_time?.slice(0, 5)} · {b.session_type} ·{" "}
                {b.guest_count} guests
                <p className="text-sm text-stone-300">
                  {b.profiles?.full_name}, {b.profiles?.phone}
                </p>
              </div>
            ))}
          {state(sel) === "free" && <p>No active order or booking today.</p>}
        </div>
      )}
    </>
  );
}

function Tracking() {
  const { rows, msg, run, load } = useRows(
    "food_orders",
    "*, profiles(full_name,phone), restaurant_tables(table_number), food_order_items(food_name,quantity)",
    "created_at",
  );
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => {
      load();
      setNow(Date.now());
    }, 10000);
    return () => clearInterval(t);
  }, []);
  const set = (id: string, v: Row) =>
    run(supabase.from("food_orders").update(v).eq("id", id));
  const cols: [string, string, string, string][] = [
    ["pending", "🕒 New", "confirmed", "Accept"],
    ["confirmed", "✅ Accepted", "preparing", "Start cooking"],
    ["preparing", "👨‍🍳 Preparing", "ready", "Mark ready"],
    ["ready", "🍽️ Ready", "served", "Mark served"],
  ];
  const mins = (iso: string) =>
    Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  return (
    <>
      <p role="status">{msg}</p>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {cols.map(([st, title, nextSt, btn]) => {
          const list = rows.filter((o) => o.order_status === st);
          return (
            <div key={st} className="rounded-2xl bg-black/30 p-3">
              <p className="mb-2 font-bold">
                {title} <span className="text-orange-300">({list.length})</span>
              </p>
              {!list.length && (
                <p className="text-sm text-stone-400">Nothing here.</p>
              )}
              {list.map((o) => {
                const m = mins(o.created_at);
                const late = (st === "pending" || st === "preparing") && m > 20;
                const cashDue =
                  o.payment_method === "cod" && o.payment_status !== "paid";
                return (
                  <div
                    key={o.id}
                    className={`card mb-2 !p-3 text-sm ${late ? "!border-red-500" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <b className="text-orange-400">
                        {o.restaurant_tables?.table_number
                          ? `Table ${o.restaurant_tables.table_number}`
                          : "Delivery"}
                      </b>
                      <span className={late ? "font-bold text-red-400" : "text-stone-300"}>
                        {late ? "⚠️ " : "⏱️ "}
                        {m} min
                      </span>
                    </div>
                    <p className="text-xs text-stone-400">{o.order_reference}</p>
                    <p className="my-1">
                      {o.food_order_items
                        .map((i: Row) => `${i.quantity} × ${i.food_name}`)
                        .join(", ")}
                    </p>
                    <p className="text-xs text-stone-300">
                      {o.profiles?.full_name}, {o.profiles?.phone}
                    </p>
                    {st === "ready" && cashDue ? (
                      <button
                        className="btn mt-2 w-full !bg-green-600"
                        onClick={() => set(o.id, { payment_status: "paid" })}
                      >
                        💵 Cash received
                      </button>
                    ) : (
                      <button
                        className="btn mt-2 w-full"
                        onClick={() => set(o.id, { order_status: nextSt })}
                      >
                        {btn}
                      </button>
                    )}
                    <div className="mt-2 flex justify-between text-xs">
                      <button type="button" className="underline" onClick={() => printKot(o)}>
                        🖨️ KOT
                      </button>
                      <button
                        type="button"
                        className="underline"
                        onClick={() =>
                          confirm(`Cancel ${o.order_reference}?`) &&
                          set(o.id, { order_status: "cancelled" })
                        }
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Orders() {
  const { rows, msg, run } = useRows(
    "food_orders",
    "*, profiles(full_name,phone), food_order_items(food_name,quantity)",
    "created_at",
  );
  const set = (id: string, v: Row) =>
    run(supabase.from("food_orders").update(v).eq("id", id));
  const next: Record<string, [string, string]> = {
    pending: ["confirmed", "Accept"],
    confirmed: ["preparing", "Start cooking"],
    preparing: ["ready", "Mark ready"],
    ready: ["served", "Mark served"],
  };
  const cartRows = rows.filter((o) => !o.table_id);
  return (
    <>
      <p role="status">{msg || (!cartRows.length && "No orders.")}</p>
      {[...cartRows].reverse().map((o) => {
        const cashDue =
          o.payment_method === "cod" && o.payment_status !== "paid";
        const open = !["served", "cancelled"].includes(o.order_status);
        return (
          <div key={o.id} className="card mb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <b>{o.order_reference}</b>: ₹{o.total_amount},{" "}
                {o.payment_method === "cod" ? "cash" : "UPI"},{" "}
                {o.payment_status}
              </span>
              <span className="rounded-full bg-black/40 px-3 py-1 text-sm">
                {o.order_status}
              </span>
            </div>
            <p>
              {o.food_order_items
                .map((i: Row) => `${i.quantity} × ${i.food_name}`)
                .join(", ")}
            </p>
            <p>
              {o.profiles.full_name}, {o.profiles.phone} {o.delivery_address}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="text-sm underline"
                onClick={() => printKot(o)}
              >
                🖨️ Print KOT
              </button>
              {open &&
                (o.order_status === "ready" && cashDue ? (
                  <button
                    className="btn !bg-green-600"
                    onClick={() => set(o.id, { payment_status: "paid" })}
                  >
                    💵 Cash received
                  </button>
                ) : (
                  next[o.order_status] && (
                    <button
                      className="btn"
                      onClick={() =>
                        set(o.id, { order_status: next[o.order_status][0] })
                      }
                    >
                      {next[o.order_status][1]}
                    </button>
                  )
                ))}
              {open && (
                <button
                  type="button"
                  className="underline"
                  onClick={() =>
                    confirm(`Cancel ${o.order_reference}?`) &&
                    set(o.id, { order_status: "cancelled" })
                  }
                >
                  Cancel order
                </button>
              )}
              {o.order_status === "served" && (
                <span className="font-bold text-green-400">✅ Served</span>
              )}
              {o.order_status === "cancelled" && (
                <span className="font-bold text-red-400">❌ Cancelled</span>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
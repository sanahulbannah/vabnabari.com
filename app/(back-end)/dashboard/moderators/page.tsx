"use client";

import { FormEvent, useEffect, useState } from "react";
import { Check, Copy, Pencil, Plus, Search, Trash2, X } from "lucide-react";

const roles = ["Moderator", "Group Leader", "Manager"];

const roleStyles: Record<string, string> = {
  Moderator: "bg-[#FFF0EC] text-[#C94B3B]",
  "Group Leader": "bg-blue-50 text-blue-700",
  Manager: "bg-violet-50 text-violet-700",
};

type Member = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  referralCode: string;
  status: boolean;
};

// আপনার router-এর path অনুযায়ী বদলে নিন
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";
const API_URL = `${API_BASE}/members`;

async function request(path: string, method = "GET", body?: object) {
  const response = await fetch(API_URL + path, {
    method,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Something went wrong");
  return result.data;
}

function getMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "Moderator",
  referralCode: "",
  status: true,
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-[#D64E3D] focus:ring-4 focus:ring-[#D64E3D]/10";

export default function ModeratorsPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [existingOpen, setExistingOpen] = useState(false);

  async function loadMembers() {
    try {
      setMembers(await request(""));
    } catch (err) {
      alert(getMessage(err));
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function changeForm(field: string, value: string | boolean) {
    setForm({ ...form, [field]: value });
  }

  function openCreate() {
    setEditId("");
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(member: Member) {
    setEditId(member.id);
    setForm({ ...member, password: "" });
    setError("");
    setModalOpen(true);
  }

  // নাম থেকে কোড বানানো, যেমন RAHIM482
  function generateCode() {
    const first = form.name.trim().split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "");
    const number = Math.floor(100 + Math.random() * 900);
    changeForm("referralCode", (first || "REF") + number);
  }

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(""), 1500);
  }

  function getError() {
    const code = form.referralCode.trim().toUpperCase();

    if (!form.name.trim()) return "নাম লিখুন।";
    if (!/^01[3-9]\d{8}$/.test(form.phone)) return "সঠিক ফোন নম্বর দিন।";
    if (!form.email.trim()) return "ইমেইল দিন।";
    if (!editId && form.password.length < 8) return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন।";
    if (!code) return "রেফারেল কোড দিন।";

    const used = members.some((m) => m.id !== editId && m.referralCode === code);
    if (used) return "এই কোডটি আরেকজনের আছে।";

    return "";
  }

  async function saveMember(event: FormEvent) {
    event.preventDefault();

    const message = getError();
    if (message) {
      setError(message);
      return;
    }

    try {
      if (editId) {
        await request("/" + editId, "PATCH", form);
      } else {
        await request("", "POST", form);
      }
      setModalOpen(false);
      await loadMembers();
    } catch (err) {
      setError(getMessage(err));
    }
  }

  async function toggleStatus(member: Member) {
    try {
      await request("/" + member.id, "PATCH", { status: !member.status });
      await loadMembers();
    } catch (err) {
      alert(getMessage(err));
    }
  }

  async function deleteMember(member: Member) {
    if (!confirm(`${member.name}-কে সরাতে চান?`)) return;

    try {
      await request("/" + member.id, "DELETE");
      await loadMembers();
    } catch (err) {
      alert(getMessage(err));
    }
  }

  function addExisting(member: Member) {
    setMembers((old) => [member, ...old.filter((m) => m.id !== member?.id)]);
    setExistingOpen(false);
  }

  const filtered = members.filter((m) => {
    const text = `${m.name} ${m.phone} ${m.email} ${m.referralCode}`.toLowerCase();
    const matchesRole = roleFilter === "All" || m.role === roleFilter;
    return matchesRole && text.includes(search.toLowerCase());
  });

  function countRole(role: string) {
    if (role === "All") return members.length;
    return members.filter((m) => m.role === role).length;
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Team Members</h1>
          <p className="mt-1 text-sm text-gray-500">Manage roles and referral codes.</p>
        </div>
        <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setExistingOpen(true)}
          className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#D64E3D]"
        >
          Existing User
        </button>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4031]"
        >
          <Plus size={18} /> Add Member
        </button>
        </div>
      </div>

      {/* রোল কার্ড, ক্লিক করলে filter হবে */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {["All", ...roles].map((role) => (
          <button
            type="button"
            key={role}
            onClick={() => setRoleFilter(role)}
            className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition ${
              roleFilter === role ? "border-[#D64E3D] ring-4 ring-[#D64E3D]/10" : "border-gray-100 hover:border-gray-300"
            }`}
          >
            <p className="text-sm text-gray-500">{role === "All" ? "All Members" : role}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{countRole(role)}</p>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-4">
          <div className="relative max-w-sm">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone or code..."
              className={`${inputClass} pl-10`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-400">
              <tr>
                {["Member", "Role", "Referral Code", "Status", "Actions"].map((title) => (
                  <th key={title} className="px-5 py-3 font-semibold">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0EC] font-bold text-[#D64E3D]">
                        {member.name[0].toUpperCase()}
                      </span>
                      <div>
                        <p className="font-semibold text-gray-800">{member.name}</p>
                        <p className="text-xs text-gray-400">{member.phone}</p>
                        <p className="text-xs text-gray-400">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${roleStyles[member.role]}`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => copyCode(member.referralCode)}
                      title="Copy code"
                      className="flex items-center gap-2 rounded-lg border border-dashed border-gray-300 px-3 py-1.5 font-mono font-semibold text-gray-700 hover:border-[#D64E3D]"
                    >
                      {member.referralCode}
                      {copied === member.referralCode ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => toggleStatus(member)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        member.status ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {member.status ? "● Active" : "● Inactive"}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openEdit(member)} title="Edit" className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:text-[#D64E3D]">
                        <Pencil size={15} />
                      </button>
                      <button type="button" onClick={() => deleteMember(member)} title="Delete" className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-400">No members found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {existingOpen && (
        <ExistingUserModal onClose={() => setExistingOpen(false)} onAdded={addExisting} />
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={saveMember} className="max-h-full w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{editId ? "Edit Member" : "Add Member"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} title="Close">
                <X size={19} />
              </button>
            </div>

            <input value={form.name} onChange={(e) => changeForm("name", e.target.value)} placeholder="Full name *" className={inputClass} />
            <input value={form.phone} onChange={(e) => changeForm("phone", e.target.value)} placeholder="Phone (01XXXXXXXXX) *" className={inputClass} />
            <input type="email" value={form.email} onChange={(e) => changeForm("email", e.target.value)} placeholder="Email *" className={inputClass} />

            {!editId && (
              <input type="password" value={form.password} onChange={(e) => changeForm("password", e.target.value)} placeholder="Password (min 8) *" className={inputClass} />
            )}

            <div className="grid grid-cols-3 gap-2">
              {roles.map((role) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => changeForm("role", role)}
                  className={`rounded-xl border px-2 py-2.5 text-sm font-medium ${
                    form.role === role ? "border-[#D64E3D] bg-[#FFF0EC] text-[#D64E3D]" : "border-gray-200 text-gray-600"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input value={form.referralCode} onChange={(e) => changeForm("referralCode", e.target.value.toUpperCase())} placeholder="Referral code *" className={`${inputClass} font-mono`} />
              <button type="button" onClick={generateCode} className="rounded-xl border border-gray-200 px-4 text-sm font-semibold hover:bg-gray-50">
                Generate
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.status} onChange={(e) => changeForm("status", e.target.checked)} className="h-4 w-4 accent-[#D64E3D]" />
              Active account
            </label>

            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

            <button type="submit" className="w-full rounded-xl bg-[#D64E3D] py-3 text-sm font-semibold text-white hover:bg-[#bd4031]">
              {editId ? "Save Changes" : "Create Member"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ExistingUserModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (member: Member) => void;
}) {
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Moderator");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // কোড বানানো, যেমন REF482913
  function generateCode() {
    const number = Math.floor(100000 + Math.random() * 900000);
    setReferralCode("REF" + number);
  }

  async function promote(event: FormEvent) {
    event.preventDefault();

    if (!phone.trim() || !referralCode.trim()) {
      setError("ফোন নম্বর আর রেফারেল কোড দিন।");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/members/promote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone: phone.trim(), role, referralCode: referralCode.trim() }),
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message);

      onAdded(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={promote} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Add Existing User</h2>
          <button type="button" onClick={onClose} title="Close">
            <X size={19} />
          </button>
        </div>

        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="User-এর ফোন নম্বর *" className={inputClass} />

        <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
          {roles.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <div className="flex gap-2">
          <input value={referralCode} onChange={(e) => setReferralCode(e.target.value.toUpperCase())} placeholder="Referral code *" className={`${inputClass} font-mono`} />
          <button type="button" onClick={generateCode} className="rounded-xl border border-gray-200 px-4 text-sm font-semibold hover:bg-gray-50">
            Generate
          </button>
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={saving} className="w-full rounded-xl bg-[#D64E3D] py-3 text-sm font-semibold text-white hover:bg-[#bd4031] disabled:opacity-60">
          {saving ? "Saving..." : "Add Member"}
        </button>
      </form>
    </div>
  );
}
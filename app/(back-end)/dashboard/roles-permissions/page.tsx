
"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ShieldCheck, KeyRound, Users, Plus, Search, MoreHorizontal,
  Pencil, Trash2, X, Check, ChevronDown, Shield, Lock,
  Settings2, CheckCircle2, AlertTriangle,
} from "lucide-react";

type Permission = {
  id: string;
  name: string;
  createdAt: string;
};

type Role = {
  id: string;
  name: string;
  createdAt: string;
  permissions: string[];
  users: number;
};

const initialPermissions: Permission[] = [
  { id: "1", name: "dashboard.view", createdAt: "2026-12-01" },
  { id: "2", name: "products.view", createdAt: "2026-12-01" },
  { id: "3", name: "products.create", createdAt: "2026-12-01" },
  { id: "4", name: "products.edit", createdAt: "2026-12-01" },
  { id: "5", name: "products.delete", createdAt: "2026-12-01" },
  { id: "6", name: "categories.manage", createdAt: "2026-12-01" },
  { id: "7", name: "attributes.manage", createdAt: "2026-12-01" },
  { id: "8", name: "units.manage", createdAt: "2026-12-01" },
  { id: "9", name: "orders.view", createdAt: "2026-12-01" },
  { id: "10", name: "orders.edit", createdAt: "2026-12-01" },
  { id: "11", name: "orders.delete", createdAt: "2026-12-01" },
  { id: "12", name: "customers.view", createdAt: "2026-12-01" },
  { id: "13", name: "customers.edit", createdAt: "2026-12-01" },
  { id: "14", name: "payments.view", createdAt: "2026-12-01" },
  { id: "15", name: "payments.manage", createdAt: "2026-12-01" },
  { id: "16", name: "reports.view", createdAt: "2026-12-01" },
  { id: "17", name: "roles.view", createdAt: "2026-12-01" },
  { id: "18", name: "roles.manage", createdAt: "2026-12-01" },
];

const initialRoles: Role[] = [
  {
    id: "1",
    name: "Super Admin",
    createdAt: "2026-12-01",
    permissions: initialPermissions.map((p) => p.id),
    users: 1,
  },
  {
    id: "2",
    name: "Manager",
    createdAt: "2026-12-02",
    permissions: ["1", "2", "3", "4", "6", "7", "8", "9", "10", "12", "14", "16"],
    users: 3,
  },
  {
    id: "3",
    name: "Moderator",
    createdAt: "2026-12-03",
    permissions: ["1", "9", "10", "14"],
    users: 2,
  },
  {
    id: "4",
    name: "Support Staff",
    createdAt: "2026-12-04",
    permissions: ["1", "2", "9", "12"],
    users: 4,
  },
];

const roleSchema = z.object({
  name: z.string().trim().min(2, "Role name must be at least 2 characters."),
});

const permissionSchema = z.object({
  name: z.string().trim()
    .min(3, "Permission name is required.")
    .regex(/^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/, "Use format like products.view"),
});

type RoleForm = z.infer<typeof roleSchema>;
type PermissionForm = z.infer<typeof permissionSchema>;

const groups = [
  { label: "Dashboard", prefix: "dashboard" },
  { label: "Products", prefix: "products" },
  { label: "Categories", prefix: "categories" },
  { label: "Attributes & Units", prefix: "attributes" },
  { label: "Orders", prefix: "orders" },
  { label: "Customers", prefix: "customers" },
  { label: "Payments", prefix: "payments" },
  { label: "Reports", prefix: "reports" },
  { label: "Roles & Permissions", prefix: "roles" },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

export default function RolesPermissionsPage() {
  const [roles, setRoles] = useState(initialRoles);
  const [permissions, setPermissions] = useState(initialPermissions);
  const [activeTab, setActiveTab] = useState<"roles" | "permissions">("roles");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"role" | "permission" | "delete" | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "role" | "permission"; id: string } | null>(null);
  const [notice, setNotice] = useState("");

  const roleForm = useForm<RoleForm>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: "" },
  });

  const permissionForm = useForm<PermissionForm>({
    resolver: zodResolver(permissionSchema),
    defaultValues: { name: "" },
  });

  const filteredRoles = useMemo(
    () => roles.filter((r) => r.name.toLowerCase().includes(search.toLowerCase())),
    [roles, search]
  );

  const filteredPermissions = useMemo(
    () => permissions.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [permissions, search]
  );

  const totalAssignments = roles.reduce((sum, role) => sum + role.permissions.length, 0);

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2500);
  }

  function openCreateRole() {
    setEditingRole(null);
    roleForm.reset({ name: "" });
    setSelectedPermissions([]);
    setModal("role");
  }

  function openEditRole(role: Role) {
    setEditingRole(role);
    roleForm.reset({ name: role.name });
    setSelectedPermissions(role.permissions);
    setModal("role");
  }

  function saveRole(values: RoleForm) {
    const duplicate = roles.some(
      (r) => r.name.toLowerCase() === values.name.toLowerCase() && r.id !== editingRole?.id
    );
    if (duplicate) {
      roleForm.setError("name", { message: "This role name already exists." });
      return;
    }

    if (editingRole) {
      setRoles((prev) =>
        prev.map((r) =>
          r.id === editingRole.id
            ? { ...r, name: values.name, permissions: selectedPermissions }
            : r
        )
      );
      showNotice("Role updated successfully.");
    } else {
      setRoles((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          name: values.name,
          createdAt: new Date().toISOString().slice(0, 10),
          permissions: selectedPermissions,
          users: 0,
        },
      ]);
      showNotice("Role created successfully.");
    }
    setModal(null);
  }

  function openCreatePermission() {
    setEditingPermission(null);
    permissionForm.reset({ name: "" });
    setModal("permission");
  }

  function openEditPermission(permission: Permission) {
    setEditingPermission(permission);
    permissionForm.reset({ name: permission.name });
    setModal("permission");
  }

  function savePermission(values: PermissionForm) {
    const duplicate = permissions.some(
      (p) => p.name.toLowerCase() === values.name.toLowerCase() && p.id !== editingPermission?.id
    );
    if (duplicate) {
      permissionForm.setError("name", { message: "This permission already exists." });
      return;
    }

    if (editingPermission) {
      setPermissions((prev) =>
        prev.map((p) => p.id === editingPermission.id ? { ...p, name: values.name } : p)
      );
      showNotice("Permission updated successfully.");
    } else {
      setPermissions((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          name: values.name,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ]);
      showNotice("Permission created successfully.");
    }
    setModal(null);
  }

  function confirmDelete() {
    if (!deleteTarget) return;

    if (deleteTarget.type === "role") {
      const target = roles.find((r) => r.id === deleteTarget.id);
      if (target?.users) {
        showNotice("This role has assigned users. Reassign them before deleting.");
        setModal(null);
        return;
      }
      setRoles((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showNotice("Role deleted.");
    } else {
      const used = roles.some((r) => r.permissions.includes(deleteTarget.id));
      if (used) {
        showNotice("This permission is assigned to roles. Remove it first.");
        setModal(null);
        return;
      }
      setPermissions((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showNotice("Permission deleted.");
    }

    setDeleteTarget(null);
    setModal(null);
  }

  function togglePermission(id: string) {
    setSelectedPermissions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleGroup(prefix: string) {
    const ids = permissions
      .filter((p) => p.name.startsWith(`${prefix}.`))
      .map((p) => p.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedPermissions.includes(id));

    setSelectedPermissions((prev) =>
      allSelected
        ? prev.filter((id) => !ids.includes(id))
        : [...new Set([...prev, ...ids])]
    );
  }

  function openDelete(type: "role" | "permission", id: string) {
    setDeleteTarget({ type, id });
    setModal("delete");
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 text-gray-900 sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-500">
            <ShieldCheck size={16} /> Settings <span>/</span> Roles & Permissions
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Roles & Permissions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage roles and control access to admin dashboard features.
          </p>
        </div>
        <button
          onClick={activeTab === "roles" ? openCreateRole : openCreatePermission}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bd4032]"
        >
          <Plus size={18} />
          {activeTab === "roles" ? "Create Role" : "Create Permission"}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Roles", value: roles.length, icon: ShieldCheck, color: "bg-orange-50 text-[#D64E3D]" },
          { label: "Total Permissions", value: permissions.length, icon: KeyRound, color: "bg-blue-50 text-blue-600" },
          { label: "Assigned Users", value: roles.reduce((s, r) => s + r.users, 0), icon: Users, color: "bg-purple-50 text-purple-600" },
          { label: "Permission Assignments", value: totalAssignments, icon: Lock, color: "bg-green-50 text-green-600" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-bold">{stat.value}</p>
              </div>
              <div className={`rounded-xl p-3 ${stat.color}`}>
                <stat.icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <div className="flex rounded-xl bg-gray-100 p-1">
          <button
            onClick={() => { setActiveTab("roles"); setSearch(""); }}
            className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
              activeTab === "roles" ? "bg-white text-[#D64E3D] shadow-sm" : "text-gray-500"
            }`}
          >
            <span className="flex items-center gap-2"><Shield size={16} /> Roles</span>
          </button>
          <button
            onClick={() => { setActiveTab("permissions"); setSearch(""); }}
            className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
              activeTab === "permissions" ? "bg-white text-[#D64E3D] shadow-sm" : "text-gray-500"
            }`}
          >
            <span className="flex items-center gap-2"><KeyRound size={16} /> Permissions</span>
          </button>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={activeTab === "roles" ? "Search roles..." : "Search permissions..."}
            className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D64E3D]"
          />
        </div>
      </div>

      {/* Roles Table */}
      {activeTab === "roles" && (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="font-bold">All Roles</h2>
              <p className="mt-1 text-xs text-gray-500">{filteredRoles.length} roles found</p>
            </div>
            <span className="rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#D64E3D]">
              Role Management
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Role Name</th>
                  <th className="px-5 py-4 font-semibold">Permissions</th>
                  <th className="px-5 py-4 font-semibold">Assigned Users</th>
                  <th className="px-5 py-4 font-semibold">Created At</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRoles.map((role) => (
                  <tr key={role.id} className="transition hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1ED] text-[#D64E3D]">
                          <ShieldCheck size={19} />
                        </div>
                        <div>
                          <p className="font-semibold">{role.name}</p>
                          <p className="mt-0.5 text-xs text-gray-400">ID: {role.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                        {role.permissions.length} permissions
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-2 text-gray-600">
                        <Users size={15} className="text-gray-400" /> {role.users} users
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-500">{role.createdAt}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => { setSelectedRole(role); setSelectedPermissions(role.permissions); }}
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 hover:text-[#D64E3D]"
                          title="View permissions"
                        >
                          <KeyRound size={16} />
                        </button>
                        <button
                          onClick={() => openEditRole(role)}
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50 hover:text-[#D64E3D]"
                          title="Edit role"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => openDelete("role", role.id)}
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                          title="Delete role"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRoles.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-gray-400">No roles found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Permissions Table */}
      {activeTab === "permissions" && (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="font-bold">All Permissions</h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage permission names and their role assignments.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredPermissions.map((permission) => {
              const assignedCount = roles.filter((r) => r.permissions.includes(permission.id)).length;
              return (
                <div key={permission.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-[#D64E3D]/30 hover:bg-[#FFF9F7]">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600"><KeyRound size={17} /></div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{permission.name}</p>
                      <p className="mt-1 text-xs text-gray-400">{assignedCount} roles assigned</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => openEditPermission(permission)} className="rounded-lg p-2 text-gray-400 hover:bg-white hover:text-[#D64E3D]" title="Edit">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => openDelete("permission", permission.id)} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredPermissions.length === 0 && (
              <p className="col-span-full py-12 text-center text-sm text-gray-400">No permissions found.</p>
            )}
          </div>
        </div>
      )}

      {/* Permission Detail / Assignment Panel */}
      {selectedRole && (
        <div className="rounded-2xl border border-[#D64E3D]/20 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#D64E3D]">Role permission details</p>
              <h3 className="mt-1 text-lg font-bold">{selectedRole.name}</h3>
              <p className="mt-1 text-sm text-gray-500">{selectedRole.permissions.length} assigned permissions</p>
            </div>
            <button onClick={() => setSelectedRole(null)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {permissions.filter((p) => selectedRole.permissions.includes(p.id)).map((p) => (
              <span key={p.id} className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700">{p.name}</span>
            ))}
            {selectedRole.permissions.length === 0 && <p className="text-sm text-gray-400">No permissions assigned.</p>}
          </div>
          <button onClick={() => openEditRole(selectedRole)} className="mt-5 flex items-center gap-2 rounded-xl bg-[#D64E3D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]">
            <Settings2 size={16} /> Manage Permissions
          </button>
        </div>
      )}

      {/* Create / Edit Role Modal */}
      {modal === "role" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold">{editingRole ? "Edit Role" : "Create New Role"}</h2>
                <p className="mt-1 text-xs text-gray-500">Set the role name and assign permissions.</p>
              </div>
              <button onClick={() => setModal(null)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X size={19} /></button>
            </div>

            <form onSubmit={roleForm.handleSubmit(saveRole)} className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-5 overflow-y-auto p-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold">Role Name <span className="text-red-500">*</span></label>
                  <input {...roleForm.register("name")} placeholder="e.g. Manager" className={inputClass} />
                  {roleForm.formState.errors.name && <p className="mt-1 text-xs text-red-500">{roleForm.formState.errors.name.message}</p>}
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold">Assign Permissions</h3>
                      <p className="mt-1 text-xs text-gray-500">Select the permissions this role can access.</p>
                    </div>
                    <span className="rounded-lg bg-[#FFF1ED] px-3 py-1.5 text-xs font-bold text-[#D64E3D]">
                      {selectedPermissions.length} selected
                    </span>
                  </div>

                  <div className="space-y-3">
                    {groups.map((group) => {
                      const groupPermissions = permissions.filter((p) => p.name.startsWith(`${group.prefix}.`));
                      if (!groupPermissions.length) return null;
                      const allSelected = groupPermissions.every((p) => selectedPermissions.includes(p.id));
                      return (
                        <div key={group.prefix} className="overflow-hidden rounded-xl border border-gray-200">
                          <button type="button" onClick={() => toggleGroup(group.prefix)} className="flex w-full items-center justify-between bg-gray-50 px-4 py-3 text-left">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold">{group.label}</span>
                              <span className="text-xs text-gray-400">{groupPermissions.filter((p) => selectedPermissions.includes(p.id)).length}/{groupPermissions.length}</span>
                            </div>
                            <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${allSelected ? "bg-green-100 text-green-700" : "bg-white text-gray-500"}`}>
                              {allSelected ? "Selected" : "Select all"}
                            </span>
                          </button>
                          <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2">
                            {groupPermissions.map((permission) => (
                              <label key={permission.id} className="flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition hover:bg-gray-50">
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(permission.id)}
                                  onChange={() => togglePermission(permission.id)}
                                  className="h-4 w-4 accent-[#D64E3D]"
                                />
                                <span className="text-sm text-gray-700">{permission.name}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {permissions.filter((p) => !groups.some((g) => p.name.startsWith(`${g.prefix}.`))).length > 0 && (
                      <div className="rounded-xl border border-gray-200 p-4">
                        <p className="mb-3 text-sm font-semibold">Other Permissions</p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {permissions.filter((p) => !groups.some((g) => p.name.startsWith(`${g.prefix}.`))).map((p) => (
                            <label key={p.id} className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-gray-50">
                              <input type="checkbox" checked={selectedPermissions.includes(p.id)} onChange={() => togglePermission(p.id)} className="h-4 w-4 accent-[#D64E3D]" />
                              <span className="text-sm">{p.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
                <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]">
                  {editingRole ? "Save Changes" : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Permission Modal */}
      {modal === "permission" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="font-bold">{editingPermission ? "Edit Permission" : "Create Permission"}</h2>
                <p className="mt-1 text-xs text-gray-500">Use a unique dot-separated permission name.</p>
              </div>
              <button onClick={() => setModal(null)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={permissionForm.handleSubmit(savePermission)} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold">Permission Name <span className="text-red-500">*</span></label>
                <input {...permissionForm.register("name")} placeholder="e.g. products.view" className={inputClass} />
                {permissionForm.formState.errors.name && <p className="mt-1 text-xs text-red-500">{permissionForm.formState.errors.name.message}</p>}
                <p className="mt-2 text-xs text-gray-400">Example: orders.edit, products.delete, reports.view</p>
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
                <button type="submit" className="rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]">
                  {editingPermission ? "Save Changes" : "Create Permission"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {modal === "delete" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle size={23} />
            </div>
            <h2 className="text-center text-lg font-bold">Confirm Delete</h2>
            <p className="mt-2 text-center text-sm leading-6 text-gray-500">
              Are you sure you want to delete this {deleteTarget?.type}? This action cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={() => setModal(null)} className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
              <button onClick={confirmDelete} className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {notice && (
        <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 size={18} className="shrink-0 text-green-400" />
          {notice}
        </div>
      )}
    </div>
  );
}

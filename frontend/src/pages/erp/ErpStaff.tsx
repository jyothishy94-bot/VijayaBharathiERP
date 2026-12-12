import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  UserPlus,
  Edit3,
  Trash2,
  X,
  Shield,
  UserCog,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { ErpLayout } from "@/components/ErpLayout";
import {
  ErpStaffMember,
  ErpUser,
  createErpStaff,
  deleteErpStaff,
  fetchErpStaff,
  getStoredErpToken,
  getStoredErpUser,
  updateErpStaff,
} from "@/lib/erpApi";
import { VALID_CLASSES } from "@/lib/firebase";

const SECTIONS = ["A", "B", "C", "D"] as const;

export default function ErpStaff() {
  const [, setLocation] = useLocation();
  const [user] = useState<ErpUser | null>(() => getStoredErpUser());
  const [staffList, setStaffList] = useState<ErpStaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"teacher" | "principal">("teacher");
  const [assignedGrade, setAssignedGrade] = useState("Class 9");
  const [assignedSection, setAssignedSection] = useState("A");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (!getStoredErpToken() || !user) {
      setLocation("/");
      return;
    }
  }, [user, setLocation]);

  const loadStaff = async () => {
    if (!user || user.role !== "principal") {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const items = await fetchErpStaff();
      setStaffList(items);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load staff accounts.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return null;

  if (user.role !== "principal") {
    return (
      <ErpLayout user={user} title="Staff & Users" showBack>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
          <Shield className="w-8 h-8 text-amber-600 mx-auto" />
          <h2 className="font-serif font-bold text-lg text-slate-900">Principal Access Only</h2>
          <p className="text-xs text-slate-600">
            Only the Principal / Admin account can create, edit, or delete teacher and staff logins.
          </p>
        </div>
      </ErpLayout>
    );
  }

  const openAdd = () => {
    setEditingUsername(null);
    setUsername("");
    setName("");
    setRole("teacher");
    setAssignedGrade("Class 9");
    setAssignedSection("A");
    setPassword("");
    setModalError("");
    setShowModal(true);
  };

  const openEdit = (member: ErpStaffMember) => {
    setEditingUsername(member.username);
    setUsername(member.username);
    setName(member.name);
    setRole(member.role);
    setAssignedGrade(member.assignedGrade || "Class 9");
    setAssignedSection(member.assignedSection || "A");
    setPassword("");
    setModalError("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    if (!name.trim() || (!editingUsername && (!username.trim() || !password.trim()))) {
      setModalError("Please fill all required fields.");
      return;
    }
    setSaving(true);
    try {
      if (editingUsername) {
        await updateErpStaff(editingUsername, {
          name: name.trim(),
          role,
          assignedGrade: role === "teacher" ? assignedGrade : "",
          assignedSection: role === "teacher" ? assignedSection : "",
          ...(password.trim() ? { password: password.trim() } : {}),
        });
      } else {
        await createErpStaff({
          username: username.trim().toLowerCase(),
          name: name.trim(),
          role,
          assignedGrade: role === "teacher" ? assignedGrade : "",
          assignedSection: role === "teacher" ? assignedSection : "",
          password: password.trim(),
        });
      }
      setShowModal(false);
      await loadStaff();
    } catch (err: any) {
      setModalError(err.message || "Failed to save staff account.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: ErpStaffMember) => {
    if (member.username === "principal") return;
    if (!window.confirm(`Delete staff account "${member.name}" (${member.username})?`)) return;
    try {
      await deleteErpStaff(member.username);
      await loadStaff();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to delete staff account.");
    }
  };

  return (
    <ErpLayout user={user} title="Staff & Users" showBack>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-serif font-bold text-lg text-slate-900">Department Accounts</h2>
          <p className="text-xs text-slate-600">Create and assign real Teacher &amp; Staff logins</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-bold shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#244B3C]" />
          <span className="text-xs font-medium">Loading staff accounts...</span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {staffList.map((member) => (
            <div
              key={member.username}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#F3E8F7] text-[#9333EA] flex items-center justify-center shrink-0">
                  <UserCog className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-slate-900 truncate">{member.name}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                      {member.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono truncate">
                    ID: {member.username}
                    {member.assignedGrade
                      ? ` • ${member.assignedGrade} - ${member.assignedSection}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(member)}
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                  aria-label="Edit staff"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {member.username !== "principal" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(member)}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                    aria-label="Delete staff"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-serif font-bold text-base text-slate-900">
                {editingUsername ? `Edit Staff (${editingUsername})` : "Create Staff Account"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              {modalError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {modalError}
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Staff ID *
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingUsername)}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. teacher9a"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. S. Lakshmi Devi"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Role</label>
                  <select
                    value={role}
                    disabled={editingUsername === "principal"}
                    onChange={(e) => setRole(e.target.value as "teacher" | "principal")}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none disabled:opacity-60"
                  >
                    <option value="teacher">Teacher</option>
                    <option value="principal">Principal</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {editingUsername ? "Reset Password (optional)" : "Password *"}
                  </label>
                  <input
                    type="password"
                    required={!editingUsername}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingUsername ? "Leave blank to keep" : "Enter password"}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none"
                  />
                </div>
              </div>

              {role === "teacher" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Assigned Class
                    </label>
                    <select
                      value={assignedGrade}
                      onChange={(e) => setAssignedGrade(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none"
                    >
                      {VALID_CLASSES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Assigned Section
                    </label>
                    <select
                      value={assignedSection}
                      onChange={(e) => setAssignedSection(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none"
                    >
                      {SECTIONS.map((s) => (
                        <option key={s} value={s}>
                          Section {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#244B3C] text-white text-xs font-bold"
                >
                  {saving ? "Saving..." : editingUsername ? "Save Changes" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ErpLayout>
  );
}

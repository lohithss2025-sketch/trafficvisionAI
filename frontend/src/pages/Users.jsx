import React, { useState, useEffect } from "react";
import { User, Mail, Phone, Lock, Eye, EyeOff, ShieldCheck, ShieldAlert } from "lucide-react";
import { userService } from "../services/auth";
import PageHeader from "../components/layout/PageHeader";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Badge from "../components/ui/Badge";
import toast from "react-hot-toast";

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create User form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("OPERATOR");
  const [creating, setCreating] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await userService.listUsers();
      setUsers(data);
    } catch (err) {
      console.error("List users error:", err);
      toast.error("Failed to fetch user database records. Admin privileges required.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (userId) => {
    try {
      const updated = await userService.toggleUserActive(userId);
      toast.success(`Account status of '${updated.full_name}' toggled successfully.`);
      setUsers(users.map(u => u.id === userId ? { ...u, is_active: updated.is_active } : u));
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || "Failed to toggle account status.");
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      const updated = await userService.changeUserRole(userId, newRole);
      toast.success(`Role of '${updated.full_name}' updated to ${updated.role}.`);
      setUsers(users.map(u => u.id === userId ? { ...u, role: updated.role } : u));
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || "Failed to modify role.");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();

    if (!fullName || fullName.length < 2) {
      toast.error("Please enter a valid name (min 2 chars).");
      return;
    }
    if (!email) {
      toast.error("Email address is required.");
      return;
    }
    if (!password || password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    setCreating(true);
    try {
      const newUser = await userService.register(fullName, email, phone, password, role);
      toast.success(`Successfully registered new user '${newUser.full_name}'.`);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setRole("OPERATOR");
      fetchUsers();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || "Failed to register new account.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Register operators, modify system access roles, and audit account states."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Users Table */}
        <div className="bg-card p-6 rounded-xl border border-border lg:col-span-2 space-y-4 shadow-soft">
          <h2 className="text-lg font-bold text-text">Registered Personnel</h2>
          
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[200px] space-y-2">
              <div className="animate-spin h-6 w-6 border-b-2 border-primary rounded-full"></div>
              <span className="text-xs text-gray-500">Querying user list...</span>
            </div>
          ) : users.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">No user accounts found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-xs uppercase font-bold text-gray-500 tracking-wider">
                    <th className="pb-3">Name / Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((userItem) => (
                    <tr key={userItem.id} className="text-sm hover:bg-gray-50 transition-colors group">
                      <td className="py-3.5">
                        <p className="font-semibold text-text">{userItem.full_name}</p>
                        <p className="text-xs text-gray-500 font-mono mt-0.5">{userItem.email}</p>
                      </td>
                      <td className="py-3.5">
                        <select
                          value={userItem.role}
                          onChange={(e) => handleChangeRole(userItem.id, e.target.value)}
                          className="bg-white border border-border text-xs rounded-lg py-1 px-2 focus:outline-none focus:border-primary text-text cursor-pointer"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="OPERATOR">OPERATOR</option>
                          <option value="AMBULANCE">AMBULANCE</option>
                          <option value="FIRE_ENGINE">FIRE_ENGINE</option>
                          <option value="GOVERNMENT">GOVERNMENT</option>
                        </select>
                      </td>
                      <td className="py-3.5">
                        <Badge variant={userItem.is_active ? "success" : "default"} size="sm">
                          {userItem.is_active ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                      <td className="py-3.5 text-right">
                        <Button
                          onClick={() => handleToggleStatus(userItem.id)}
                          variant={userItem.is_active ? "danger" : "success"}
                          size="sm"
                        >
                          {userItem.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Create User Section */}
        <div className="bg-card p-6 rounded-xl border border-border h-fit space-y-6 shadow-soft">
          <div>
            <h2 className="text-lg font-bold text-text">Create Personnel Account</h2>
            <p className="text-xs text-gray-500 mt-0.5">Register new staff members into the system database.</p>
          </div>

          <form onSubmit={handleCreateUser} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              icon={User}
              required
            />

            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@company.com"
              icon={Mail}
              required
            />

            <Input
              label="Phone Number"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 123-4567"
              icon={Phone}
            />

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              icon={Lock}
              required
            />

            <div className="space-y-1">
              <label className="text-sm font-medium text-text mb-1.5 block">Assigned Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full bg-white border border-border focus:border-primary focus:outline-none rounded-xl py-2.5 px-3.5 text-sm text-text cursor-pointer"
              >
                <option value="OPERATOR">OPERATOR</option>
                <option value="ADMIN">ADMIN</option>
                <option value="AMBULANCE">AMBULANCE</option>
                <option value="FIRE_ENGINE">FIRE_ENGINE</option>
                <option value="GOVERNMENT">GOVERNMENT</option>
              </select>
            </div>

            <Button
              type="submit"
              loading={creating}
              className="w-full"
            >
              Create Account
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Users;

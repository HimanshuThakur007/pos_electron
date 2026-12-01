import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import toast from "react-hot-toast";

export default function CustomerModal({
  mode = "add",
  selectedCustomer,
  onClose,
  //   onSave,
  scanRef,
}: any) {
  const [saving, setSaving] = useState(false);
  const { post, put } = useApi();

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    pincode: "",
  });
  //   console.log("CustomerModal - selectedCustomer:", selectedCustomer);
  /* ===============================
       PREFILL ON UPDATE
    =============================== */
  useEffect(() => {
    // Safely extract customer whether it's an object or an array!
    const customerData = Array.isArray(selectedCustomer)
      ? selectedCustomer[0]
      : selectedCustomer;
    console.log("CustomerModal - customerData for prefill:", customerData);
    if (mode === "update" && customerData?.id) {
      setForm({
        name: customerData.name || "",
        email: customerData.email || "",
        mobile: customerData.mobile || "",
        address_line1:
          customerData.address?.address_line1 ||
          customerData.address_line1 ||
          "",
        address_line2:
          customerData.address?.address_line2 ||
          customerData.address_line2 ||
          "",
        city: customerData.address?.city || customerData.city || "",
        state: customerData.address?.state || customerData.state || "",
        pincode: customerData.address?.pincode || customerData.pincode || "",
      });
    }

    if (mode === "add") {
      setForm({
        name: "",
        email: "",
        mobile: "",
        address_line1: "",
        address_line2: "",
        city: "",
        state: "",
        pincode: "",
      });
    }
  }, [selectedCustomer, mode]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSave = async () => {
    try {
      setSaving(true);

      if (!form.name.trim() || !form.mobile.trim()) {
        toast.error("Name and Mobile are required.");
        return;
      }

      const customerData = Array.isArray(selectedCustomer)
        ? selectedCustomer[0]
        : selectedCustomer;

      const payload = {
        customer_type: "retail", // Default value
        name: form.name.trim(),
        mobile: form.mobile || null,
        email: form.email || null,
        address_line1: form.address_line1 || null,
        address_line2: form.address_line2 || null,
        city: form.city || null,
        state: form.state || null,
        pincode: form.pincode || null,
        // Pass empty/null for removed fields
        company_name: null,
        gstin: null,
        pan: null,
        place_of_supply: null,
        registration_type: "regular", // Default value
      };
      const endpoint =
        mode === "add" ? "pos/customers" : `pos/customers/${customerData?.id}`;

      const res =
        mode === "add"
          ? await post(endpoint, payload)
          : await put(endpoint, payload);
      console.log("Save customer response:", res);
      if (res.error) throw new Error(res.error);

      toast.success(
        `Customer ${mode === "add" ? "added" : "updated"} successfully!`,
      );
      //   onSave(res.data);
      onClose();
      setTimeout(() => scanRef?.current?.focus(), 100);
    } catch (err: any) {
      toast.error(err.message || "Failed to save customer");
    } finally {
      setSaving(false);
    }
  };

  const titleLeft = useMemo(() => {
    if (mode === "update" && selectedCustomer?.name)
      return selectedCustomer.name;
    return mode === "add" ? "New Customer" : "Update Customer";
  }, [mode, selectedCustomer?.name]);

  /* UI helpers */
  const LBL = "text-[12px] text-slate-600 font-semibold";
  const INP =
    "w-full bg-white border border-slate-300 px-3 py-2 text-sm text-slate-900 rounded-md outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
  const FIELD_GROUP = "space-y-1";

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] bg-slate-50 border border-slate-300 shadow-2xl flex flex-col overflow-hidden rounded-xl">
        {/* HEADER */}
        <div className="bg-white text-slate-800 px-4 py-3 flex items-center justify-between border-b border-slate-200">
          <div className="text-[14px] font-semibold">{titleLeft}</div>

          <button
            onClick={() => {
              onClose();
              setTimeout(() => scanRef?.current?.focus(), 100);
            }}
            className="text-slate-500 hover:text-slate-800 p-1 rounded-full hover:bg-slate-100"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* NAME FIELDS */}
          <div className={FIELD_GROUP}>
            <label className={LBL}>Full Name *</label>
            <input
              className={INP}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Customer's full name"
              autoFocus
            />
          </div>

          {/* CONTACT FIELDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={FIELD_GROUP}>
              <label className={LBL}>Mobile Number *</label>
              <input
                className={INP}
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="10-digit mobile number"
              />
            </div>
            <div className={FIELD_GROUP}>
              <label className={LBL}>Email Address</label>
              <input
                type="email"
                className={INP}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Optional email for receipts"
              />
            </div>
          </div>

          {/* ADDRESS FIELDS */}
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={FIELD_GROUP}>
                <label className={LBL}>Address Line 1</label>
                <input
                  className={INP}
                  value={form.address_line1}
                  onChange={(e) =>
                    setForm({ ...form, address_line1: e.target.value })
                  }
                  placeholder="House No, Building Name"
                />
              </div>
              <div className={FIELD_GROUP}>
                <label className={LBL}>Address Line 2</label>
                <input
                  className={INP}
                  value={form.address_line2}
                  onChange={(e) =>
                    setForm({ ...form, address_line2: e.target.value })
                  }
                  placeholder="Street, Area, Landmark"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={FIELD_GROUP}>
                <label className={LBL}>City</label>
                <input
                  className={INP}
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="City"
                />
              </div>
              <div className={FIELD_GROUP}>
                <label className={LBL}>State</label>
                <input
                  className={INP}
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="State"
                />
              </div>
              <div className={FIELD_GROUP}>
                <label className={LBL}>Pincode</label>
                <input
                  className={INP}
                  value={form.pincode}
                  onChange={(e) =>
                    setForm({ ...form, pincode: e.target.value })
                  }
                  placeholder="6-digit Pincode"
                />
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER ACTIONS */}
        <div className="bg-white px-5 py-3 border-t border-slate-200 flex justify-end gap-3">
          <button
            onClick={() => {
              onClose();
              setTimeout(() => scanRef?.current?.focus(), 100);
            }}
            className="px-4 py-2 text-sm font-medium bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : mode === "add"
                ? "Save Customer"
                : "Update Customer"}
          </button>
        </div>
      </div>
    </div>
  );
}

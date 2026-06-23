"use client";

import { useState } from "react";
import { Modal, Button, Field, Input, Select } from "@/components/ui";

export type NewCustomer = { id: string; name: string; type: string; contact: string | null };

export default function CustomerForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (c: NewCustomer) => void;
}) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [type, setType] = useState("SELLER");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) {
      setErr("Name is required");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, contact, type, notes }),
    });
    const j = await res.json();
    setBusy(false);
    if (j.ok) {
      onCreated?.(j.customer);
      onClose();
    } else setErr(j.error || "Failed to add customer");
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add customer"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Add customer
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Contact" hint="phone / email / handle">
          <Input value={contact} onChange={(e) => setContact(e.target.value)} />
        </Field>
        <Field label="Type">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="SELLER">Seller</option>
            <option value="BUYER">Buyer</option>
            <option value="BOTH">Buyer &amp; Seller</option>
          </Select>
        </Field>
        <Field label="Notes">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {err && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
      </div>
    </Modal>
  );
}

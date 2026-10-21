'use client';
import { useState } from 'react';
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react';
import type { Address } from '@/types';
import { useStore } from '@/store/store';
import { DemoNote, Modal, PageHeading } from '@/components/ui/primitives';
export function AddressForm({
  address,
  onSaved,
}: {
  address?: Address;
  onSaved: (id: string) => void;
}) {
  const store = useStore();
  const [error, setError] = useState('');
  const fields = [
    { key: 'name', label: 'Full name', auto: 'name' },
    {
      key: 'phone',
      label: 'Mobile number',
      auto: 'tel',
      pattern: '[6-9][0-9]{9}',
      title: 'Enter a 10-digit Indian mobile number',
      mode: 'tel',
    },
    { key: 'line', label: 'House, street & locality', auto: 'street-address' },
    { key: 'city', label: 'City', auto: 'address-level2' },
    { key: 'state', label: 'State', auto: 'address-level1' },
    {
      key: 'pin',
      label: 'PIN code',
      auto: 'postal-code',
      pattern: '[1-9][0-9]{5}',
      title: 'Enter a valid 6-digit PIN code',
      mode: 'numeric',
    },
  ];
  return (
    <form
      className="address-form"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const next = Object.fromEntries(
          fields.map((f) => [f.key, String(data.get(f.key) || '').trim()]),
        ) as unknown as Address;
        if (fields.some((f) => !next[f.key as keyof Address])) {
          setError('Please complete every address field.');
          return;
        }
        next.id = address?.id || crypto.randomUUID();
        store.saveAddress(next);
        store.notify('Address saved on this device.');
        onSaved(next.id);
      }}
    >
      {fields.map((f) => (
        <label key={f.key} className={`field ${f.key === 'line' ? 'wide' : ''}`}>
          {f.label}
          <input
            name={f.key}
            autoComplete={f.auto}
            inputMode={f.mode as 'tel' | 'numeric' | undefined}
            defaultValue={address?.[f.key as keyof Address]}
            pattern={f.pattern}
            title={f.title}
            required
            maxLength={f.key === 'phone' ? 10 : f.key === 'pin' ? 6 : 120}
          />
        </label>
      ))}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button className="button full wide" type="submit">
        Save address locally
      </button>
    </form>
  );
}
export function AddressManager({
  select,
  selected,
}: {
  select?: (id: string) => void;
  selected?: string;
}) {
  const store = useStore();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  return (
    <>
      <div className="address-list">
        {store.addresses.map((a) => (
          <article className={`address-card ${selected === a.id ? 'selected' : ''}`} key={a.id}>
            {select && (
              <input
                type="radio"
                name="address"
                aria-label={`Deliver to ${a.name}, ${a.line}`}
                checked={selected === a.id}
                onChange={() => select(a.id)}
              />
            )}
            <div>
              <h3>{a.name}</h3>
              <p>
                {a.line}
                <br />
                {a.city}, {a.state} {a.pin}
                <br />
                {a.phone}
              </p>
            </div>
            <div className="address-actions">
              <button
                className="icon-button small"
                aria-label={`Edit address ${a.name}`}
                onClick={() => setEditing(a)}
              >
                <Pencil size={16} />
              </button>
              <button
                className="icon-button small"
                aria-label={`Delete address ${a.name}`}
                onClick={() => setDeleting(a.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {!store.addresses.length && (
        <p className="address-empty">
          <MapPin size={22} /> Add a delivery address to get started.
        </p>
      )}
      <button className="button outline full" onClick={() => setEditing('new')}>
        <Plus size={17} />
        Add new address
      </button>
      {editing && (
        <Modal
          title={editing === 'new' ? 'New address' : 'Edit address'}
          onClose={() => setEditing(null)}
        >
          <p className="small-note">
            Stored only in this browser. Use sample details for this demo.
          </p>
          <AddressForm
            address={editing === 'new' ? undefined : editing}
            onSaved={(id) => {
              select?.(id);
              setEditing(null);
            }}
          />
        </Modal>
      )}
      {deleting && (
        <Modal title="Delete this address?" onClose={() => setDeleting(null)}>
          <p>This removes the address from this browser.</p>
          <div className="modal-actions">
            <button className="button outline" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button
              className="button"
              onClick={() => {
                store.deleteAddress(deleting);
                if (selected === deleting) select?.('');
                setDeleting(null);
              }}
            >
              Delete address
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Addresses() {
  return (
    <div className="page narrow-page">
      <PageHeading title="Addresses" back />
      <DemoNote />
      <AddressManager />
    </div>
  );
}

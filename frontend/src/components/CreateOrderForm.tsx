import { useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { CreateOrderInput, Order } from '../api/types';
import { parseAmount } from '../lib/format';
import { Spinner } from './Icon';

interface Props {
  disabled: boolean;
  onCreate: (input: CreateOrderInput) => Promise<Order>;
  onCreated: (order: Order) => void;
}

type Errors = Partial<Record<'customerId' | 'total' | 'form', string>>;

function validate(customerId: string, total: string): Errors {
  const errors: Errors = {};
  if (!customerId.trim()) errors.customerId = 'Escribe el ID del cliente, por ejemplo c-42.';
  const amount = parseAmount(total);
  if (!total.trim()) errors.total = 'Escribe el total del pedido.';
  else if (amount === null) errors.total = 'Usa solo números, con hasta dos decimales: 150 o 150.50.';
  else if (amount <= 0) errors.total = 'El total debe ser mayor que 0.';
  return errors;
}

export function CreateOrderForm({ disabled, onCreate, onCreated }: Props) {
  const id = useId();
  const [customerId, setCustomerId] = useState('');
  const [total, setTotal] = useState('');
  const [formError, setFormError] = useState<string>();
  // Un campo se valida en vivo solo si el usuario ya lo editó y salió de él, o tras intentar enviar.
  const [dirty, setDirty] = useState({ customerId: false, total: false });
  const [blurred, setBlurred] = useState({ customerId: false, total: false });
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const totalRef = useRef<HTMLInputElement>(null);
  const customerRef = useRef<HTMLInputElement>(null);

  const live = validate(customerId, total);
  const showField = (f: 'customerId' | 'total') => attempted || (dirty[f] && blurred[f]);
  const shown: Errors = {
    customerId: showField('customerId') ? live.customerId : undefined,
    total: showField('total') ? live.total : undefined,
    form: formError,
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(customerId, total);
    setAttempted(true);
    setFormError(undefined);
    if (found.customerId) return customerRef.current?.focus();
    if (found.total) return totalRef.current?.focus();

    setSubmitting(true);
    try {
      const order = await onCreate({ customerId: customerId.trim(), total: parseAmount(total)! });
      onCreated(order);
      setTotal('');
      setAttempted(false);
      setDirty({ customerId: false, total: false });
      setBlurred({ customerId: false, total: false });
      totalRef.current?.focus();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'No se pudo registrar el pedido.';
      setFormError(`orders-api rechazó el pedido: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="card__title">
        Registrar pedido
      </h2>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor={`${id}-customer`}>ID del cliente</label>
          <input
            ref={customerRef}
            id={`${id}-customer`}
            className="input input--mono"
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setDirty((d) => ({ ...d, customerId: true }));
            }}
            onBlur={() => setBlurred((b) => ({ ...b, customerId: true }))}
            placeholder="ej. c-42"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(shown.customerId)}
            aria-describedby={shown.customerId ? `${id}-customer-err` : undefined}
          />
          {shown.customerId && (
            <p id={`${id}-customer-err`} className="field__error">
              {shown.customerId}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${id}-total`}>Total (MXN)</label>
          <div className="input-affix">
            <span aria-hidden="true">$</span>
            <input
              ref={totalRef}
              id={`${id}-total`}
              className="input input--mono"
              value={total}
              onChange={(e) => {
                setTotal(e.target.value);
                setDirty((d) => ({ ...d, total: true }));
              }}
              onBlur={() => setBlurred((b) => ({ ...b, total: true }))}
              placeholder="0.00"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={Boolean(shown.total)}
              aria-describedby={`${id}-total-hint${shown.total ? ` ${id}-total-err` : ''}`}
            />
          </div>
          <p id={`${id}-total-hint`} className="field__hint">
            Mayor que 0, con hasta dos decimales.
          </p>
          {shown.total && (
            <p id={`${id}-total-err`} className="field__error">
              {shown.total}
            </p>
          )}
        </div>

        {shown.form && (
          <p className="form__error" role="alert">
            {shown.form}
          </p>
        )}

        <button type="submit" className="btn btn--primary" disabled={disabled || submitting}>
          {submitting ? (
            <>
              <Spinner /> Registrando…
            </>
          ) : (
            'Registrar pedido'
          )}
        </button>
      </form>
    </section>
  );
}

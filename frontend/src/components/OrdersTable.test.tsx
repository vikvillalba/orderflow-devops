import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Order } from '../api/types';
import { OrdersTable } from './OrdersTable';

const orders: Order[] = [
  { id: 1001, customerId: 'c-42', total: 310, status: 'CONFIRMED' },
  { id: 1002, customerId: 'c-77', total: 89.9, status: 'CREATED' },
];

const base = {
  loading: false,
  error: null,
  disabled: false,
  sending: new Set<number>(),
  highlightId: null,
  onReload: vi.fn(),
  onConfirm: vi.fn(),
};

describe('OrdersTable', () => {
  it('invita a registrar el primer pedido cuando no hay ninguno', () => {
    render(<OrdersTable {...base} orders={[]} />);
    expect(screen.getByText('Aún no hay pedidos')).toBeInTheDocument();
  });

  it('lista del más reciente al más antiguo y confirma un pedido', async () => {
    const onConfirm = vi.fn();
    render(<OrdersTable {...base} orders={orders} onConfirm={onConfirm} />);

    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]).getByText('#1002')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Enviar confirmación del pedido 1002' }));
    expect(onConfirm).toHaveBeenCalledWith(orders[1]);
  });

  it('filtra por estado y por búsqueda', async () => {
    render(<OrdersTable {...base} orders={orders} />);

    await userEvent.click(screen.getByRole('button', { name: /Por confirmar/ }));
    expect(screen.queryByText('#1001')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Todos/ }));
    await userEvent.type(screen.getByLabelText('Buscar pedidos'), 'zzz');
    expect(screen.getByText('Ningún pedido coincide')).toBeInTheDocument();
  });

  it('desactiva el botón del pedido que se está enviando', () => {
    render(<OrdersTable {...base} orders={orders} sending={new Set([1002])} />);
    expect(screen.getByRole('button', { name: 'Enviar confirmación del pedido 1002' })).toBeDisabled();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../api/client';
import { CreateOrderForm } from './CreateOrderForm';

const order = { id: 1001, customerId: 'c-42', total: 150, status: 'CREATED' as const };

describe('CreateOrderForm', () => {
  it('muestra cómo corregir los campos y no llama a la API', async () => {
    const onCreate = vi.fn();
    render(<CreateOrderForm disabled={false} onCreate={onCreate} onCreated={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    expect(screen.getByText('Escribe el ID del cliente, por ejemplo c-42.')).toBeInTheDocument();
    expect(screen.getByText('Escribe el total del pedido.')).toBeInTheDocument();
    expect(screen.getByLabelText('ID del cliente')).toHaveFocus();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('rechaza un total de cero', async () => {
    render(<CreateOrderForm disabled={false} onCreate={vi.fn()} onCreated={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('ID del cliente'), 'c-42');
    await userEvent.type(screen.getByLabelText('Total (MXN)'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    expect(screen.getByText('El total debe ser mayor que 0.')).toBeInTheDocument();
  });

  it('envía el pedido normalizado y limpia el total', async () => {
    const onCreate = vi.fn().mockResolvedValue(order);
    const onCreated = vi.fn();
    render(<CreateOrderForm disabled={false} onCreate={onCreate} onCreated={onCreated} />);

    await userEvent.type(screen.getByLabelText('ID del cliente'), '  c-42 ');
    await userEvent.type(screen.getByLabelText('Total (MXN)'), '1,250.50');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    expect(onCreate).toHaveBeenCalledWith({ customerId: 'c-42', total: 1250.5 });
    expect(onCreated).toHaveBeenCalledWith(order);
    expect(screen.getByLabelText('Total (MXN)')).toHaveValue('');
  });

  it('no marca error en el total vacío al salir del campo tras registrar', async () => {
    render(<CreateOrderForm disabled={false} onCreate={vi.fn().mockResolvedValue(order)} onCreated={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('ID del cliente'), 'c-42');
    await userEvent.type(screen.getByLabelText('Total (MXN)'), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    await userEvent.tab();

    expect(screen.queryByText('Escribe el total del pedido.')).not.toBeInTheDocument();
  });

  it('muestra el motivo cuando la API rechaza el pedido', async () => {
    const onCreate = vi.fn().mockRejectedValue(new ApiError(400, 'total must be positive'));
    render(<CreateOrderForm disabled={false} onCreate={onCreate} onCreated={vi.fn()} />);

    await userEvent.type(screen.getByLabelText('ID del cliente'), 'c-42');
    await userEvent.type(screen.getByLabelText('Total (MXN)'), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('total must be positive');
  });
});

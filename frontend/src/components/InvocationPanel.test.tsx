import { render, screen } from '@testing-library/react';
import { InvocationPanel } from './InvocationPanel';

describe('InvocationPanel', () => {
  it('explica qué hacer antes de la primera confirmación', () => {
    render(<InvocationPanel invocation={null} />);
    expect(screen.getByText(/Usa «Enviar confirmación» en un pedido/)).toBeInTheDocument();
  });

  it('muestra el recorrido completo y el mensaje de la Lambda', () => {
    render(
      <InvocationPanel
        invocation={{
          orderId: 1003,
          customerId: 'c-42',
          phase: 'success',
          roundTripMs: 450,
          response: {
            order: { id: 1003, customerId: 'c-42', total: 150, status: 'CONFIRMED' },
            notification: { orderId: '1003', customerId: 'c-42', message: 'Order 1003 confirmed' },
            lambdaMs: 412,
          },
        }}
      />,
    );
    expect(screen.getByText('412 ms')).toBeInTheDocument();
    expect(screen.getByText('38 ms')).toBeInTheDocument();
    expect(screen.getAllByText(/Order 1003 confirmed/).length).toBeGreaterThan(0);
  });

  it('señala la Lambda como el paso que falló cuando no hay credenciales', () => {
    render(
      <InvocationPanel
        invocation={{
          orderId: 1003,
          customerId: 'c-42',
          phase: 'error',
          error: { status: 503, message: 'Unable to load credentials' },
        }}
      />,
    );
    expect(screen.getByText(/notifications-lambda/).closest('li')).toHaveClass('route__step--error');
    expect(screen.getByText('Unable to load credentials')).toBeInTheDocument();
    expect(screen.getByText(/credenciales de AWS \(AWS_PROFILE/)).toBeInTheDocument();
  });
});

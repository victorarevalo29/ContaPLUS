import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import JournalLinesEditor from '../JournalLinesEditor.jsx';

const renderWithForm = ({ defaultValues, accounts }) => {
  let methodsRef;
  const Wrapper = () => {
    const methods = useForm({ defaultValues });
    methodsRef = methods;

    return (
      <FormProvider {...methods}>
        <JournalLinesEditor
          control={methods.control}
          setValue={methods.setValue}
          accounts={accounts}
        />
      </FormProvider>
    );
  };

  return {
    ...render(<Wrapper />),
    methods: methodsRef
  };
};

describe('JournalLinesEditor', () => {
  const accounts = [
    { id: 'cash', code: '1-001', name: 'Caja' },
    { id: 'sales', code: '4-001', name: 'Ventas' }
  ];

  it('shows balanced status and totals when lines offset each other', () => {
    const { methods } = renderWithForm({
      defaultValues: {
        lines: [
          { account: 'cash', description: 'Cobro', debit: 100, credit: 0 },
          { account: 'sales', description: 'Venta', debit: 0, credit: 100 }
        ]
      },
      accounts
    });

    expect(screen.getByText(/Total Debe:/)).toHaveTextContent('100.00');
    expect(screen.getByText(/Total Haber:/)).toHaveTextContent('100.00');
    expect(screen.getByText('Asiento balanceado')).toBeInTheDocument();
    expect(methods.getValues('isBalanced')).toBe(true);
  });

  it('marks entry as unbalanced when debits and credits differ', async () => {
    const { methods } = renderWithForm({
      defaultValues: {
        lines: [
          { account: 'cash', description: 'Cobro', debit: 100, credit: 0 },
          { account: 'sales', description: 'Venta', debit: 0, credit: 100 }
        ]
      },
      accounts
    });

    const debitInput = screen.getAllByLabelText('Debe')[0];
    fireEvent.change(debitInput, { target: { value: '125' } });

    await waitFor(() => {
      expect(screen.getByText('Debe = Haber')).toBeInTheDocument();
    });
    expect(screen.getByText(/Total Debe:/)).toHaveTextContent('125.00');
    expect(screen.getByText(/Total Haber:/)).toHaveTextContent('100.00');
    expect(methods.getValues('isBalanced')).toBe(false);
  });

  it('appends new empty lines when requested', () => {
    renderWithForm({
      defaultValues: {
        lines: [
          { account: 'cash', description: 'Cobro', debit: 100, credit: 0 },
          { account: 'sales', description: 'Venta', debit: 0, credit: 100 }
        ]
      },
      accounts
    });

    fireEvent.click(screen.getByRole('button', { name: /Agregar línea/i }));
    const removeButtons = screen.getAllByRole('button', { name: /Eliminar línea/i });
    expect(removeButtons).toHaveLength(3);
  });
});

import { useRef, useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import { expensesApi } from '../../services/expenses.js';
import BudgetAlert from '../groups/BudgetAlert.jsx';
import DeleteExpenseModal from './DeleteExpenseModal.jsx';
import { AmountField, CategoryField, DateField, TitleField } from './ExpenseFields.jsx';
import ExpenseSummary from './ExpenseSummary.jsx';
import GroupChip from './GroupChip.jsx';
import PaidByCard from './PaidByCard.jsx';
import SplitCard from './SplitCard.jsx';
import useExpenseForm from './useExpenseForm.js';
import useMediaQuery from './useMediaQuery.js';
import './expense-form.css';

// The Add / Edit expense screen (Figma Add Expense, desktop and mobile). Mobile stacks the
// cards; desktop puts the details and "Paid by" on the left and the split and summary on the right.
export default function ExpenseForm({ expense, startGroupId }) {
  const { data, groups, me, usersById, busy, run, goBack, navigate } = useApp();
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const formRef = useRef(null);

  const editing = Boolean(expense);
  const form = useExpenseForm({ expense, groups, groupId: startGroupId, usersById, meId: me.id });
  const variant = isDesktop ? 'desktop' : 'mobile';
  const backToList = () => goBack(editing ? '/expenses' : `/groups/${form.group?.id || ''}`);

  const save = async event => {
    event.preventDefault();
    const payload = form.buildPayload();
    if (!payload) {
      // Wait for the error messages to appear, then jump to the first one.
      setTimeout(() => formRef.current?.querySelector('[data-invalid]')?.focus(), 0);
      return;
    }
    const saved = await run(() => (editing ? expensesApi.update(expense.id, payload) : expensesApi.create(payload)));
    if (saved) backToList();
  };

  const remove = async () => {
    const removed = await run(() => expensesApi.remove(expense.id));
    if (removed) {
      setConfirmingDelete(false);
      navigate('/expenses');
    }
  };

  const title = editing ? 'Edit Expense' : 'Add Expense';
  const chip = (
    <GroupChip group={form.group} groups={groups} locked={editing || Boolean(startGroupId)} onChange={form.changeGroup} />
  );
  const split = <SplitCard form={form} meId={me.id} />;
  const paidBy = (
    <PaidByCard members={form.members} value={form.paidBy} onChange={form.setPaidBy} avatarSize={isDesktop ? 33 : 30} />
  );
  const summary = <ExpenseSummary totalPaise={form.amountPaise} people={form.memberIds.length} />;
  const category = <CategoryField value={form.category} onChange={form.setCategory} />;
  const titleField = <TitleField variant={variant} value={form.title} onChange={form.setTitle} error={form.errors.title} />;
  const amountField = (
    <AmountField variant={variant} value={form.amountText} onChange={form.setAmountText} error={form.errors.amount} />
  );
  const dateField = <DateField value={form.date} onChange={form.setDate} />;

  const footer = (
    <div className="expense-form__actions">
      <button type="button" className="expense-form__cancel" onClick={backToList}>
        Cancel
      </button>
      <button type="submit" form="expense-form" className="expense-form__save" disabled={busy}>
        <span className="icon expense-form__save-icon" />
        {busy ? 'Saving…' : 'Save Expense'}
      </button>
    </div>
  );

  const deleteButton = editing && (
    <button type="button" className="expense-form__delete" onClick={() => setConfirmingDelete(true)}>
      Delete expense
    </button>
  );

  return (
    <Screen back={!isDesktop} nav={false} narrow footer={footer}>
      <form id="expense-form" ref={formRef} className="expense-form" onSubmit={save} noValidate>
        <div className="expense-form__heading">
          {isDesktop && (
            <button type="button" className="expense-form__back" aria-label="Go back" onClick={backToList}>
              <span className="icon icon--back" />
            </button>
          )}
          <h1>{title}</h1>
          {chip}
        </div>

        <BudgetAlert group={form.group} expenses={data.expenses} amount={form.amountPaise / 100} excludeId={expense?.id} />

        {isDesktop ? (
          <div className="expense-form__columns">
            <div className="expense-form__column">
              <section className="expense-form__card expense-form__details">
                <h2>Expense details</h2>
                {titleField}
                <div className="expense-form__amount-date">
                  {amountField}
                  {dateField}
                </div>
                {category}
              </section>
              {paidBy}
            </div>
            <div className="expense-form__column expense-form__column--side">
              {split}
              {summary}
            </div>
          </div>
        ) : (
          <div className="expense-form__stack">
            <div className="expense-form__hero">
              {amountField}
              {titleField}
            </div>
            {split}
            <section className="expense-form__card expense-form__details">
              <h2>Expense details</h2>
              {category}
              {dateField}
            </section>
            {paidBy}
            {summary}
          </div>
        )}
        {deleteButton}
      </form>
      {confirmingDelete && (
        <DeleteExpenseModal
          title={expense.title}
          busy={busy}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={remove}
        />
      )}
    </Screen>
  );
}

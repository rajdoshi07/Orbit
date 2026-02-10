import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Trash2, Calendar, Repeat, Play, Check } from "lucide-react";
import { useRecurringTransactions } from "@/hooks/useRecurringTransactions";
import { useProcessRecurringTransactions } from "@/hooks/useProcessRecurringTransactions";
import { format } from "date-fns";
import { useBudgetBook } from "@/contexts/BudgetBookContext";

export const RecurringTransactionsList = () => {
  const { recurringTransactions, isLoading, updateRecurring, deleteRecurring } = useRecurringTransactions();
  const { currentBudgetBook } = useBudgetBook();

  if (isLoading) {
    return <div className="text-center py-8">Loading recurring transactions...</div>;
  }

  const activeTransactions = recurringTransactions.filter(t => t.is_active);
  const inactiveTransactions = recurringTransactions.filter(t => !t.is_active);

  const handleToggleActive = (id: string, currentStatus: boolean) => {
    updateRecurring({ id, is_active: !currentStatus });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this recurring transaction?')) {
      deleteRecurring(id);
    }
  };

  const formatFrequency = (frequency: string) => {
    return frequency.charAt(0).toUpperCase() + frequency.slice(1);
  };

  const TransactionCard = ({ transaction }: { transaction: any }) => {
    const { mutate: processNow, isPending } = useProcessRecurringTransactions(transaction.id);

    return (
      <Card className="p-4 mb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={transaction.type === 'income' ? 'default' : 'destructive'}>
                {transaction.type.toUpperCase()}
              </Badge>
              <Badge variant="outline" className="flex items-center gap-1">
                <Repeat className="h-3 w-3" />
                {formatFrequency(transaction.frequency)}
              </Badge>
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-lg">
                {transaction.currency} {transaction.amount.toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">{transaction.description}</p>

              {transaction.categories && (
                <p className="text-sm">
                  <span className="font-medium">Category:</span> {transaction.categories.name}
                  {transaction.subcategories && ` → ${transaction.subcategories.name}`}
                </p>
              )}

              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>Next: {format(new Date(transaction.next_execution_at), 'MMM dd, yyyy HH:mm')}</span>
                </div>
                {transaction.last_executed_at && (
                  <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <Check className="h-3 w-3" />
                    <span>Last: {format(new Date(transaction.last_executed_at), 'MMM dd, HH:mm')}</span>
                  </div>
                )}
                {transaction.end_date && (
                  <span>Ends: {format(new Date(transaction.end_date), 'MMM dd, yyyy')}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => processNow()}
              disabled={isPending || !transaction.is_active || currentBudgetBook?.status === 'frozen'}
              title={currentBudgetBook?.status === 'frozen' ? "Book is frozen" : "Process this recurring transaction now"}
            >
              <Play className={`h-4 w-4 ${isPending ? 'animate-spin' : ''}`} />
            </Button>
            <Switch
              checked={transaction.is_active}
              onCheckedChange={() => handleToggleActive(transaction.id, transaction.is_active)}
              disabled={currentBudgetBook?.status === 'frozen'}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDelete(transaction.id)}
              disabled={currentBudgetBook?.status === 'frozen'}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {activeTransactions.length === 0 && inactiveTransactions.length === 0 ? (
        <Card className="p-8 text-center">
          <Repeat className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-lg font-medium mb-2">No Recurring Transactions</p>
          <p className="text-sm text-muted-foreground">
            Schedule recurring income or expenses to automate your finances.
          </p>
        </Card>
      ) : (
        <>
          {activeTransactions.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Active ({activeTransactions.length})</h3>
              {activeTransactions.map(transaction => (
                <TransactionCard key={transaction.id} transaction={transaction} />
              ))}
            </div>
          )}

          {inactiveTransactions.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-3 text-muted-foreground">
                Inactive ({inactiveTransactions.length})
              </h3>
              {inactiveTransactions.map(transaction => (
                <TransactionCard key={transaction.id} transaction={transaction} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};


import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DollarSign,
  Plus,
  CheckCircle,
  Clock,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface ProjectFinanceManagerProps {
  projectId: string;
  projectName: string;
}

export function ProjectFinanceManager({ projectId, projectName }: ProjectFinanceManagerProps) {
  const records = useQuery(anyApi.financial.getMyFinancialRecords as any, { project_id: projectId }) as any[] | undefined;
  const createRecord = useMutation(anyApi.financial.createFinancialRecord as any);
  const deleteRecord = useMutation(anyApi.financial.deleteFinancialRecord as any);
  const updateRecord = useMutation(anyApi.financial.updateFinancialRecord as any);

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [form, setForm] = useState({
    type: "income" as "income" | "expense",
    amount: "",
    currency: "INR",
    description: "",
    category: "",
    date: new Date().toISOString().split("T")[0],
    is_paid: false,
  });

  const income = (records ?? []).filter((r: any) => r.type === "income");
  const expenses = (records ?? []).filter((r: any) => r.type === "expense");

  const totalIncome = income.reduce((sum: number, r: any) => sum + (r.amount || 0), 0);
  const totalExpenses = expenses.reduce((sum: number, r: any) => sum + (r.amount || 0), 0);
  const balance = totalIncome - totalExpenses;

  async function handleAdd() {
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (!form.date) {
      toast.error("Please select a date");
      return;
    }
    try {
      await createRecord({
        project_id: projectId,
        type: form.type,
        amount: Number(form.amount),
        currency: form.currency,
        description: form.description || undefined,
        category: form.category || undefined,
        date: form.date,
        is_paid: form.is_paid,
      } as any);
      toast.success("Record added successfully");
      setIsAddDialogOpen(false);
      setForm({
        type: "income",
        amount: "",
        currency: "INR",
        description: "",
        category: "",
        date: new Date().toISOString().split("T")[0],
        is_paid: false,
      });
    } catch (err: any) {
      toast.error("Failed to add record");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this record?")) return;
    try {
      await deleteRecord({ id: id as any } as any);
      toast.success("Record deleted");
    } catch (err: any) {
      toast.error("Failed to delete record");
    }
  }

  async function togglePaid(record: any) {
    try {
      await updateRecord({ id: record._id, is_paid: !record.is_paid } as any);
    } catch (err: any) {
      toast.error("Failed to update record");
    }
  }

  const formatCurrency = (amount: number, currency = "INR") => {
    const symbol = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
    return `${symbol}${amount.toLocaleString()}`;
  };

  if (records === undefined) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-32 bg-muted rounded-lg mb-4" />
          <div className="h-48 bg-muted rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Income</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
            <p className="text-xs text-muted-foreground">{income.length} record{income.length !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-muted-foreground">{expenses.length} record{expenses.length !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${balance >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(balance)}
            </div>
            <p className="text-xs text-muted-foreground">Net position</p>
          </CardContent>
        </Card>
      </div>

      {/* Records */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Financial Records — {projectName}
              </CardTitle>
              <CardDescription>Track income and expenses for this project</CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Record
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle>Add Financial Record</DialogTitle>
                  <DialogDescription>Record an income or expense for this project.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                      value={form.type}
                      onChange={(e) => setForm(f => ({ ...f, type: e.target.value as "income" | "expense" }))}
                    >
                      <option value="income">Income</option>
                      <option value="expense">Expense</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount</Label>
                      <Input
                        id="amount"
                        type="number"
                        placeholder="5000"
                        value={form.amount}
                        onChange={(e) => setForm(f => ({ ...f, amount: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Currency</Label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                        value={form.currency}
                        onChange={(e) => setForm(f => ({ ...f, currency: e.target.value }))}
                      >
                        <option value="INR">INR</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm(f => ({ ...f, date: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Input
                      id="category"
                      placeholder="e.g. Hosting, Design, Consulting"
                      value={form.category}
                      onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      placeholder="Optional notes"
                      value={form.description}
                      onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                      rows={2}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_paid"
                      checked={form.is_paid}
                      onChange={(e) => setForm(f => ({ ...f, is_paid: e.target.checked }))}
                      className="rounded"
                    />
                    <Label htmlFor="is_paid">Mark as paid</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleAdd}>Add Record</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Records Yet</h3>
              <p className="text-muted-foreground mb-4">Start tracking income and expenses for this project.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(records ?? []).map((record: any) => (
                <div key={record._id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => togglePaid(record)}
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title={record.is_paid ? "Mark as unpaid" : "Mark as paid"}
                    >
                      {record.is_paid
                        ? <CheckCircle className="h-5 w-5 text-green-500" />
                        : <Clock className="h-5 w-5" />}
                    </button>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={record.type === "income" ? "default" : "secondary"}>
                          {record.type}
                        </Badge>
                        {record.category && (
                          <span className="text-xs text-muted-foreground">{record.category}</span>
                        )}
                      </div>
                      <p className={`font-semibold ${record.type === "income" ? "text-green-600" : "text-red-600"}`}>
                        {record.type === "expense" ? "−" : "+"}{formatCurrency(record.amount, record.currency)}
                      </p>
                      {record.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{record.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {new Date(record.date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(record._id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import {
  Plus,
  Wallet,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Calendar,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';
import AddExpenseDialog from '../components/AddExpenseDialog';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [aiTips, setAiTips] = useState('');
  const [loading, setLoading] = useState(true);
  const [tipsLoading, setTipsLoading] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [period, setPeriod] = useState('month');

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchData();
  }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [expensesRes, summaryRes] = await Promise.all([
        axios.get(`${API}/expenses`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }),
        axios.get(`${API}/reports/summary?period=${period}`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }),
      ]);

      setExpenses(expensesRes.data.slice(0, 5));
      setSummary(summaryRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAITips = async () => {
    setTipsLoading(true);
    try {
      const response = await axios.post(
        `${API}/ai/savings-tips`,
        { period },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }
      );
      setAiTips(response.data.tips);
    } catch (error) {
      toast.error('Erro ao gerar dicas');
      console.error(error);
    } finally {
      setTipsLoading(false);
    }
  };

  const handleExpenseAdded = () => {
    fetchData();
    setShowAddExpense(false);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });
  };

  const COLORS = ['#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#EF4444'];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div data-testid="dashboard-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2
              className="text-4xl sm:text-5xl font-bold text-[#022C22] tracking-tight"
              style={{ fontFamily: 'Outfit' }}
            >
              Dashboard
            </h2>
            <p className="text-base text-[#022C22]/70 mt-2">Visão geral das suas finanças</p>
          </div>
          <Button
            data-testid="add-expense-btn"
            onClick={() => setShowAddExpense(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-6 py-6 font-semibold hover:-translate-y-1 transition-all shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Despesa
          </Button>
        </div>

        {/* Period Selector */}
        <div className="flex gap-2">
          {['week', 'month', 'year'].map((p) => (
            <Button
              key={p}
              data-testid={`period-${p}-btn`}
              onClick={() => setPeriod(p)}
              variant={period === p ? 'default' : 'outline'}
              className={`rounded-xl ${
                period === p
                  ? 'bg-cyan-500 hover:bg-cyan-600 text-white'
                  : 'border-2 border-gray-200 hover:border-cyan-500'
              }`}
            >
              {p === 'week' && 'Semana'}
              {p === 'month' && 'Mês'}
              {p === 'year' && 'Ano'}
            </Button>
          ))}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="bg-white rounded-2xl border border-gray-200 p-6 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">
                    Total Gasto
                  </p>
                  <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                    {formatCurrency(summary?.total_expenses || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-white rounded-2xl border border-gray-200 p-6 hover:-translate-y-1 hover:shadow-lg hover:border-cyan-500/30 transition-all duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">
                    Total de Despesas
                  </p>
                  <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                    {summary?.total_count || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="bg-white rounded-2xl border border-gray-200 p-6 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">
                    Média por Despesa
                  </p>
                  <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                    {formatCurrency(summary?.average_expense || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Charts */}
        {summary && summary.by_category && summary.by_category.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart */}
            <Card className="bg-white rounded-2xl border border-gray-200 p-6">
              <h3 className="text-xl font-semibold text-[#022C22] mb-4" style={{ fontFamily: 'Outfit' }}>
                Gastos por Categoria
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={summary.by_category.slice(0, 5)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="category" stroke="#022C22" />
                  <YAxis stroke="#022C22" />
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="total" fill="#10B981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            {/* Pie Chart */}
            <Card className="bg-white rounded-2xl border border-gray-200 p-6">
              <h3 className="text-xl font-semibold text-[#022C22] mb-4" style={{ fontFamily: 'Outfit' }}>
                Distribuição
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={summary.by_category}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percentage }) => `${category} (${percentage.toFixed(0)}%)`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="total"
                  >
                    {summary.by_category.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        {/* AI Tips Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="ai-gradient rounded-2xl border border-cyan-200 p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-semibold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                  Dicas de Economia com IA
                </h3>
              </div>

              {aiTips ? (
                <div className="prose prose-sm max-w-none">
                  <p className="text-[#022C22]/80 leading-relaxed whitespace-pre-wrap">{aiTips}</p>
                </div>
              ) : (
                <p className="text-[#022C22]/70 mb-4">
                  Clique no botão abaixo para receber dicas personalizadas baseadas nos seus gastos.
                </p>
              )}

              <Button
                data-testid="generate-tips-btn"
                onClick={fetchAITips}
                disabled={tipsLoading}
                className="mt-4 bg-cyan-500 hover:bg-cyan-600 text-white rounded-xl px-6 py-3 font-semibold"
              >
                {tipsLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Gerando dicas...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {aiTips ? 'Gerar Novas Dicas' : 'Gerar Dicas'}
                  </>
                )}
              </Button>
            </div>
          </Card>
        </motion.div>

        {/* Recent Expenses */}
        <Card className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
              Despesas Recentes
            </h3>
            <Button
              data-testid="view-all-expenses-btn"
              onClick={() => (window.location.href = '/expenses')}
              variant="ghost"
              className="text-cyan-600 hover:text-cyan-700"
            >
              Ver todas
              <ArrowUpRight className="ml-1 w-4 h-4" />
            </Button>
          </div>

          {expenses.length === 0 ? (
            <div className="text-center py-12">
              <img
                src="https://images.unsplash.com/photo-1580508174046-170816f65662?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwcGlnZ3klMjBiYW5rJTIwZmluYW5jZSUyMHNhdmluZ3N8ZW58MHx8fHwxNzc0OTA2OTg4fDA&ixlib=rb-4.1.0&q=85"
                alt="Sem despesas"
                className="w-48 h-48 object-cover rounded-2xl mx-auto mb-4 opacity-50"
              />
              <p className="text-[#022C22]/60">Nenhuma despesa registrada ainda</p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((expense) => (
                <motion.div
                  key={expense.expense_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-colors"
                  data-testid="expense-item"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-[#022C22]">{expense.description}</p>
                      {expense.is_auto_categorized && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-cyan-50 text-cyan-600 text-xs font-medium">
                          <Sparkles className="w-3 h-3" />
                          IA
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-sm text-[#022C22]/60">{expense.category}</span>
                      <span className="text-sm text-[#022C22]/40">•</span>
                      <span className="text-sm text-[#022C22]/60 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(expense.date)}
                      </span>
                    </div>
                  </div>
                  <p className="text-lg font-semibold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                    {formatCurrency(expense.amount)}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Add Expense Dialog */}
      <AddExpenseDialog
        open={showAddExpense}
        onOpenChange={setShowAddExpense}
        onSuccess={handleExpenseAdded}
      />
    </Layout>
  );
};

export default Dashboard;

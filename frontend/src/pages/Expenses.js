import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Plus, Search, Calendar, Trash2, Edit, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AddExpenseDialog from '../components/AddExpenseDialog';
import { motion } from 'framer-motion';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categories, setCategories] = useState([]);

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterExpenses();
  }, [expenses, searchTerm, categoryFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [expensesRes, categoriesRes] = await Promise.all([
        axios.get(`${API}/expenses`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }),
        axios.get(`${API}/categories`, {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }),
      ]);

      setExpenses(expensesRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      toast.error('Erro ao carregar despesas');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const filterExpenses = () => {
    let filtered = expenses;

    if (searchTerm) {
      filtered = filtered.filter((exp) =>
        exp.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter((exp) => exp.category.toLowerCase() === categoryFilter.toLowerCase());
    }

    setFilteredExpenses(filtered);
  };

  const handleDelete = async (expenseId) => {
    if (!window.confirm('Tem certeza que deseja excluir esta despesa?')) return;

    try {
      await axios.delete(`${API}/expenses/${expenseId}`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      toast.success('Despesa excluída com sucesso!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao excluir despesa');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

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
      <div data-testid="expenses-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2
              className="text-4xl sm:text-5xl font-bold text-[#022C22] tracking-tight"
              style={{ fontFamily: 'Outfit' }}
            >
              Despesas
            </h2>
            <p className="text-base text-[#022C22]/70 mt-2">
              {filteredExpenses.length} despesa{filteredExpenses.length !== 1 ? 's' : ''}
            </p>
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

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              data-testid="search-input"
              placeholder="Buscar por descrição..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger
              data-testid="category-filter"
              className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
            >
              <SelectValue placeholder="Todas as categorias" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.category_id} value={cat.name.toLowerCase()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Expenses List */}
        {filteredExpenses.length === 0 ? (
          <Card className="bg-white rounded-2xl border border-gray-200 p-12">
            <div className="text-center">
              <img
                src="https://images.unsplash.com/photo-1580508174046-170816f65662?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwcGlnZ3klMjBiYW5rJTIwZmluYW5jZSUyMHNhdmluZ3N8ZW58MHx8fHwxNzc0OTA2OTg4fDA&ixlib=rb-4.1.0&q=85"
                alt="Sem despesas"
                className="w-48 h-48 object-cover rounded-2xl mx-auto mb-4 opacity-50"
              />
              <p className="text-[#022C22]/60">Nenhuma despesa encontrada</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredExpenses.map((expense, index) => (
              <motion.div
                key={expense.expense_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  data-testid="expense-card"
                  className="bg-white rounded-2xl border border-gray-200 p-6 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-[#022C22]">{expense.description}</h3>
                        {expense.is_auto_categorized && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-cyan-50 text-cyan-600 text-xs font-medium">
                            <Sparkles className="w-3 h-3" />
                            IA
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-[#022C22]/60">
                        <span className="font-medium">{expense.category}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(expense.date)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <p
                        className="text-2xl font-bold text-[#022C22]"
                        style={{ fontFamily: 'Outfit' }}
                      >
                        {formatCurrency(expense.amount)}
                      </p>
                      <Button
                        data-testid="delete-expense-btn"
                        onClick={() => handleDelete(expense.expense_id)}
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AddExpenseDialog
        open={showAddExpense}
        onOpenChange={setShowAddExpense}
        onSuccess={() => {
          fetchData();
          setShowAddExpense(false);
        }}
      />
    </Layout>
  );
};

export default Expenses;
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Reports = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');

  const token = localStorage.getItem('token');

  useEffect(() => {
    fetchData();
  }, [period]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/summary?period=${period}`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      setSummary(response.data);
    } catch (error) {
      toast.error('Erro ao carregar relatórios');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const COLORS = ['#10B981', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#EF4444', '#6366F1', '#94A3B8'];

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
      <div data-testid="reports-page" className="space-y-8">
        <div>
          <h2
            className="text-4xl sm:text-5xl font-bold text-[#022C22] tracking-tight"
            style={{ fontFamily: 'Outfit' }}
          >
            Relatórios
          </h2>
          <p className="text-base text-[#022C22]/70 mt-2">Análise detalhada dos seus gastos</p>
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

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white rounded-2xl border border-gray-200 p-6">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">Total Gasto</p>
            <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
              {formatCurrency(summary?.total_expenses || 0)}
            </p>
          </Card>
          <Card className="bg-white rounded-2xl border border-gray-200 p-6">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">Total de Despesas</p>
            <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
              {summary?.total_count || 0}
            </p>
          </Card>
          <Card className="bg-white rounded-2xl border border-gray-200 p-6">
            <p className="text-xs tracking-[0.2em] uppercase font-bold text-[#022C22]/60 mb-2">Média por Despesa</p>
            <p className="text-3xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
              {formatCurrency(summary?.average_expense || 0)}
            </p>
          </Card>
        </div>

        {summary && summary.by_category && summary.by_category.length > 0 ? (
          <>
            {/* Bar Chart */}
            <Card className="bg-white rounded-2xl border border-gray-200 p-6">
              <h3 className="text-2xl font-semibold text-[#022C22] mb-6" style={{ fontFamily: 'Outfit' }}>
                Gastos por Categoria
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={summary.by_category}>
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
              <h3 className="text-2xl font-semibold text-[#022C22] mb-6" style={{ fontFamily: 'Outfit' }}>
                Distribuição por Categoria
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={summary.by_category}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ category, percentage }) => `${category}: ${percentage.toFixed(1)}%`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="total"
                  >
                    {summary.by_category.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            {/* Category Details Table */}
            <Card className="bg-white rounded-2xl border border-gray-200 p-6">
              <h3 className="text-2xl font-semibold text-[#022C22] mb-6" style={{ fontFamily: 'Outfit' }}>
                Detalhamento por Categoria
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-sm font-bold text-[#022C22]/60 uppercase tracking-wider">
                        Categoria
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-bold text-[#022C22]/60 uppercase tracking-wider">
                        Quantidade
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-bold text-[#022C22]/60 uppercase tracking-wider">
                        Total
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-bold text-[#022C22]/60 uppercase tracking-wider">
                        Porcentagem
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.by_category.map((cat, index) => (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            ></div>
                            <span className="font-medium text-[#022C22]">{cat.category}</span>
                          </div>
                        </td>
                        <td className="text-right py-4 px-4 text-[#022C22]/70">{cat.count}</td>
                        <td className="text-right py-4 px-4 font-semibold text-[#022C22]">
                          {formatCurrency(cat.total)}
                        </td>
                        <td className="text-right py-4 px-4 text-[#022C22]/70">{cat.percentage.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        ) : (
          <Card className="bg-white rounded-2xl border border-gray-200 p-12">
            <div className="text-center">
              <img
                src="https://images.unsplash.com/photo-1580508174046-170816f65662?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwcGlnZ3klMjBiYW5rJTIwZmluYW5jZSUyMHNhdmluZ3N8ZW58MHx8fHwxNzc0OTA2OTg4fDA&ixlib=rb-4.1.0&q=85"
                alt="Sem dados"
                className="w-48 h-48 object-cover rounded-2xl mx-auto mb-4 opacity-50"
              />
              <p className="text-[#022C22]/60">Nenhum dado disponível para o período selecionado</p>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Reports;
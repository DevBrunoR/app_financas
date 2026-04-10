import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { toast } from 'sonner';
import { Loader2, Sparkles } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AddExpenseDialog = ({ open, onOpenChange, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
    auto_categorize: false,
  });

  const token = localStorage.getItem('token');

  useEffect(() => {
    if (open) {
      fetchCategories();
    }
  }, [open]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        description: formData.description,
        amount: parseFloat(formData.amount),
        date: formData.date,
        auto_categorize: formData.auto_categorize,
      };

      if (!formData.auto_categorize && formData.category) {
        payload.category = formData.category;
      }

      await axios.post(`${API}/expenses`, payload, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });

      toast.success(
        formData.auto_categorize
          ? 'Despesa adicionada e categorizada automaticamente!'
          : 'Despesa adicionada com sucesso!'
      );

      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0],
        auto_categorize: false,
      });

      onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao adicionar despesa');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>
            Nova Despesa
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="description">Descrição</Label>
            <Input
              id="description"
              data-testid="expense-description-input"
              placeholder="Ex: Almoço no restaurante"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          <div>
            <Label htmlFor="amount">Valor (R$)</Label>
            <Input
              id="amount"
              data-testid="expense-amount-input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
              className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          <div>
            <Label htmlFor="date">Data</Label>
            <Input
              id="date"
              data-testid="expense-date-input"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
              className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-cyan-50 border border-cyan-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-600" />
              <div>
                <Label htmlFor="auto-categorize" className="text-sm font-semibold text-cyan-900">
                  Categorização Automática
                </Label>
                <p className="text-xs text-cyan-700">Usar IA para categorizar</p>
              </div>
            </div>
            <Switch
              id="auto-categorize"
              data-testid="auto-categorize-switch"
              checked={formData.auto_categorize}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, auto_categorize: checked, category: checked ? '' : formData.category })
              }
            />
          </div>

          {!formData.auto_categorize && (
            <div>
              <Label htmlFor="category">Categoria</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
                required={!formData.auto_categorize}
              >
                <SelectTrigger
                  data-testid="category-select"
                  className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
                >
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.category_id} value={cat.name.toLowerCase()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Button
            type="submit"
            data-testid="submit-expense-btn"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl py-6 font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {formData.auto_categorize ? 'Categorizando...' : 'Adicionando...'}
              </>
            ) : (
              'Adicionar Despesa'
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddExpenseDialog;

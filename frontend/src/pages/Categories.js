import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    icon: 'Tag',
    color: '#10B981',
  });

  const token = localStorage.getItem('token');

  const availableIcons = [
    'Tag',
    'Home',
    'Car',
    'ShoppingBag',
    'UtensilsCrossed',
    'Heart',
    'GraduationCap',
    'Smile',
    'FileText',
    'Briefcase',
    'Plane',
    'Gift',
    'Coffee',
    'Dumbbell',
    'Music',
    'Monitor',
  ];

  const availableColors = [
    '#10B981',
    '#06B6D4',
    '#3B82F6',
    '#8B5CF6',
    '#EC4899',
    '#F59E0B',
    '#EF4444',
    '#6366F1',
    '#14B8A6',
  ];

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/categories`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      setCategories(response.data);
    } catch (error) {
      toast.error('Erro ao carregar categorias');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API}/categories`, formData, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });

      toast.success('Categoria criada com sucesso!');
      setFormData({ name: '', icon: 'Tag', color: '#10B981' });
      setShowAddDialog(false);
      fetchCategories();
    } catch (error) {
      toast.error('Erro ao criar categoria');
    }
  };

  const handleDelete = async (categoryId, isDefault) => {
    if (isDefault) {
      toast.error('Não é possível excluir categorias padrão');
      return;
    }

    if (!window.confirm('Tem certeza que deseja excluir esta categoria?')) return;

    try {
      await axios.delete(`${API}/categories/${categoryId}`, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
      });
      toast.success('Categoria excluída com sucesso!');
      fetchCategories();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir categoria');
    }
  };

  const getIconComponent = (iconName) => {
    const Icon = LucideIcons[iconName] || LucideIcons.Tag;
    return Icon;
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
      <div data-testid="categories-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2
              className="text-4xl sm:text-5xl font-bold text-[#022C22] tracking-tight"
              style={{ fontFamily: 'Outfit' }}
            >
              Categorias
            </h2>
            <p className="text-base text-[#022C22]/70 mt-2">
              {categories.length} categoria{categories.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button
            data-testid="add-category-btn"
            onClick={() => setShowAddDialog(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-6 py-6 font-semibold hover:-translate-y-1 transition-all shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Categoria
          </Button>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categories.map((category, index) => {
            const Icon = getIconComponent(category.icon);
            return (
              <motion.div
                key={category.category_id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  data-testid="category-card"
                  className="bg-white rounded-2xl border border-gray-200 p-6 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300 relative group"
                >
                  {!category.is_default && (
                    <Button
                      data-testid="delete-category-btn"
                      onClick={() => handleDelete(category.category_id, category.is_default)}
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}

                  <div className="flex flex-col items-center text-center">
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                      style={{ backgroundColor: `${category.color}20` }}
                    >
                      <Icon className="w-8 h-8" style={{ color: category.color }} />
                    </div>
                    <h3 className="text-lg font-semibold text-[#022C22] mb-1">{category.name}</h3>
                    {category.is_default && (
                      <span className="text-xs text-[#022C22]/50 uppercase tracking-wider">Padrão</span>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Add Category Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>
              Nova Categoria
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="name">Nome da Categoria</Label>
              <Input
                id="name"
                data-testid="category-name-input"
                placeholder="Ex: Transporte"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="bg-gray-50 border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div>
              <Label className="mb-3 block">Ícone</Label>
              <div className="grid grid-cols-4 gap-3">
                {availableIcons.map((iconName) => {
                  const Icon = getIconComponent(iconName);
                  return (
                    <button
                      key={iconName}
                      type="button"
                      data-testid={`icon-${iconName}`}
                      onClick={() => setFormData({ ...formData, icon: iconName })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.icon === iconName
                          ? 'border-cyan-500 bg-cyan-50'
                          : 'border-gray-200 hover:border-cyan-300'
                      }`}
                    >
                      <Icon className="w-6 h-6 mx-auto" style={{ color: formData.color }} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label className="mb-3 block">Cor</Label>
              <div className="grid grid-cols-5 gap-3">
                {availableColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    data-testid={`color-${color}`}
                    onClick={() => setFormData({ ...formData, color })}
                    className={`w-full h-12 rounded-xl border-2 transition-all ${
                      formData.color === color ? 'border-gray-800 scale-110' : 'border-gray-200'
                    }`}
                    style={{ backgroundColor: color }}
                  ></button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              data-testid="submit-category-btn"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl py-6 font-semibold"
            >
              Criar Categoria
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default Categories;
import React, { useEffect, useState } from 'react';
import { EventProposal } from '../types';
import { useAuth } from '../App';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { Loader2, TrendingUp, Calendar, PieChart as PieIcon } from 'lucide-react';

const COLORS = ['#18181b', '#71717a', '#a1a1aa', '#d4d4d8', '#e4e4e7'];

export function Analytics() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventProposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      const token = localStorage.getItem('token');
      const isAdmin = user?.role === 'admin' || user?.role === 'superAdmin';
      const endpoint = isAdmin ? '/api/admin/events' : '/api/events';
      
      try {
        const response = await fetch(endpoint, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setEvents(data);
        }
      } catch (err) {
        console.error('Failed to fetch events:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [user]);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-900" />
      </div>
    );
  }

  // Process data for charts
  const categoryData = events.reduce((acc: any[], event) => {
    const existing = acc.find(i => i.name === event.category);
    if (existing) existing.value += 1;
    else acc.push({ name: event.category, value: 1 });
    return acc;
  }, []);

  const statusData = events.reduce((acc: any[], event) => {
    const existing = acc.find(i => i.name === event.status);
    if (existing) existing.value += 1;
    else acc.push({ name: event.status, value: 1 });
    return acc;
  }, []);

  const monthlyData = [
    { name: 'Jan', count: 4 },
    { name: 'Feb', count: 7 },
    { name: 'Mar', count: events.length },
    { name: 'Apr', count: 0 },
    { name: 'May', count: 0 },
    { name: 'Jun', count: 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Events by Category */}
        <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <PieIcon className="w-5 h-5 text-zinc-900" />
            <h2 className="text-lg font-semibold text-zinc-900">Events by Category</h2>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Approval Trends */}
        <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-zinc-900" />
            <h2 className="text-lg font-semibold text-zinc-900">Approval Status Distribution</h2>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#18181b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Activity */}
        <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <Calendar className="w-5 h-5 text-zinc-900" />
            <h2 className="text-lg font-semibold text-zinc-900">Monthly Event Activity</h2>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#18181b" strokeWidth={2} dot={{ r: 4, fill: '#18181b' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useAuth } from '../App';
import { EventProposal, EventStatus } from '../types';
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Calendar as CalendarIcon,
  MapPin,
  Users
} from 'lucide-react';
import { cn } from '../utils/cn';
import { format } from 'date-fns';

export function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventProposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await fetch('/api/events', {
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

    if (user) {
      fetchEvents();
    }
  }, [user]);

  const getStatusIcon = (status: EventStatus) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'rejected': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'draft': return <Clock className="w-4 h-4 text-zinc-400" />;
      default: return <AlertCircle className="w-4 h-4 text-amber-500" />;
    }
  };

  const stats = [
    { label: 'Total Events', value: events.length, color: 'bg-zinc-100' },
    { label: 'Approved', value: events.filter(e => e.status === 'approved').length, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Pending', value: events.filter(e => !['approved', 'rejected', 'draft'].includes(e.status)).length, color: 'bg-amber-50 text-amber-700' },
    { label: 'Rejected', value: events.filter(e => e.status === 'rejected').length, color: 'bg-red-50 text-red-700' },
  ];

  if (loading) {
    return <div className="p-8 text-center text-zinc-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className={cn("p-6 rounded-2xl border border-zinc-200 shadow-sm bg-white", stat.color)}>
            <p className="text-sm font-medium opacity-70 mb-1">{stat.label}</p>
            <p className="text-3xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Events List */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">Recent Event Proposals</h2>
          <button className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">View All</button>
        </div>
        
        <div className="divide-y divide-zinc-100">
          {events.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-zinc-500">No event proposals found.</p>
            </div>
          ) : (
            events.map((event) => (
              <div key={event.id} className="p-6 hover:bg-zinc-50 transition-colors group">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900 group-hover:text-zinc-900 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-sm text-zinc-500 mt-1 line-clamp-1">{event.description}</p>
                  </div>
                  <div className={cn(
                    "flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium capitalize",
                    event.status === 'approved' ? "bg-emerald-50 text-emerald-700" :
                    event.status === 'rejected' ? "bg-red-50 text-red-700" :
                    "bg-zinc-100 text-zinc-600"
                  )}>
                    {getStatusIcon(event.status)}
                    {event.status?.replace(/([A-Z])/g, ' $1')}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {event.date ? format(new Date(event.date), 'MMM dd, yyyy') : 'TBD'}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <MapPin className="w-3.5 h-3.5" />
                    {event.location || 'TBD'}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Users className="w-3.5 h-3.5" />
                    {event.expectedAudience || 0} Expected
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Clock className="w-3.5 h-3.5" />
                    {event.startTime} - {event.endTime}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

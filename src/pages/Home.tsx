import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Shield, BarChart3, Users, ArrowRight } from 'lucide-react';

export function Home() {
  return (
    <div className="max-w-5xl mx-auto">
      <section className="py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-6xl font-bold text-zinc-900 tracking-tight mb-6">
            Institutional Event Planning, <br />
            <span className="text-zinc-500 text-5xl">Simplified & Automated.</span>
          </h1>
          <p className="text-xl text-zinc-600 mb-10 max-w-2xl mx-auto">
            The all-in-one platform for educational institutions to propose, review, and approve events with enterprise-grade security and real-time analytics.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              to="/register"
              className="px-8 py-4 bg-zinc-900 text-white rounded-xl font-semibold hover:bg-zinc-800 transition-all flex items-center gap-2"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="px-8 py-4 bg-white text-zinc-900 border border-zinc-200 rounded-xl font-semibold hover:bg-zinc-50 transition-all"
            >
              Sign In
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 py-20">
        {[
          { icon: Calendar, title: 'Event Workflow', desc: 'Structured approval stages from student to admin.' },
          { icon: Shield, title: 'RBAC Security', desc: 'Role-based access control for every institution level.' },
          { icon: BarChart3, title: 'Real-time Analytics', desc: 'Track event categories, budgets, and trends.' },
          { icon: Users, title: 'Collaboration', desc: 'Seamless communication between faculty and students.' },
        ].map((feature, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 bg-white border border-zinc-200 rounded-2xl shadow-sm"
          >
            <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center mb-4">
              <feature.icon className="w-6 h-6 text-zinc-900" />
            </div>
            <h3 className="font-semibold text-zinc-900 mb-2">{feature.title}</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">{feature.desc}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
}


import React, { useState } from 'react';
import { Event, Neighborhood } from '../types';
import { NEIGHBORHOODS, CATEGORIES } from '../constants';
import { COPY } from '../copy';

interface EditEventModalProps {
  event: Event;
  /** Only admins can mark events sponsored or verified. */
  isAdmin?: boolean;
  onClose: () => void;
  onSave: (updatedEvent: Event) => void;
}

const EditEventModal: React.FC<EditEventModalProps> = ({ event, isAdmin = false, onClose, onSave }) => {
  const [formData, setFormData] = useState<Event>({ ...event });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const target = e.target;
    const name = target.name;
    const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'price' ? parseFloat(value as string) : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 backdrop-blur-xl bg-black/60 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-[2.5rem] p-8 shadow-2xl max-h-[90vh] overflow-y-auto relative">
        <button 
          onClick={onClose}
          aria-label={COPY.closeModal}
          className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors"
        >
          <i className="fas fa-times text-xl"></i>
        </button>

        <h2 className="text-3xl font-black mb-6 text-white tracking-tight">{event.id ? 'Edit event' : 'New event'}</h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Event Title</label>
            <input 
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Description</label>
            <textarea 
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Date</label>
              <input 
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Time</label>
              <input 
                type="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Neighborhood</label>
              <select 
                name="neighborhood"
                value={formData.neighborhood}
                onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
              >
                {NEIGHBORHOODS.filter(n => n !== 'All').map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Price ($)</label>
              <input 
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Ticket URL (e.g. Eventbrite)</label>
            <input 
              type="url"
              name="ticketUrl"
              value={formData.ticketUrl ?? ''}
              onChange={handleChange}
              placeholder="https://www.eventbrite.com/..."
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none placeholder-slate-500"
            />
          </div>

          <div>
            <label htmlFor="edit-venue" className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Venue</label>
            <input id="edit-venue" name="venue" value={formData.venue} onChange={handleChange} required className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none" />
          </div>
          <div>
            <label htmlFor="edit-category" className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Category</label>
            <select id="edit-category" name="category" value={formData.category} onChange={handleChange} className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none">
              {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {isAdmin && <><div className="flex items-center gap-3">
            <input 
              type="checkbox"
              id="sponsored"
              name="sponsored"
              checked={!!formData.sponsored}
              onChange={handleChange}
              className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
            />
            <label htmlFor="sponsored" className="text-sm font-bold text-slate-300">Sponsored event (show badge and pin in list)</label>
          </div>
          <div className="flex items-center gap-3">
            <input 
              type="checkbox"
              id="verifiedVenue"
              name="verifiedVenue"
              checked={!!formData.verifiedVenue}
              onChange={handleChange}
              className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
            />
            <label htmlFor="verifiedVenue" className="text-sm font-bold text-slate-300">{COPY.verifiedVenue}</label>
          </div>
          <div className="flex items-center gap-3">
            <input 
              type="checkbox"
              id="verified"
              name="verified"
              checked={!!formData.verified}
              onChange={handleChange}
              className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
            />
            <label htmlFor="verified" className="text-sm font-bold text-slate-300">{COPY.seattleSocialVerified}</label>
          </div></>}

          <div className="pt-4 flex gap-4">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-4 rounded-2xl bg-slate-800 text-slate-400 font-bold hover:bg-slate-750 transition-colors"
            >
              CANCEL
            </button>
            <button 
              type="submit"
              className="flex-1 py-4 rounded-2xl bg-cyan-500 text-slate-900 font-black hover:bg-cyan-400 transition-colors shadow-lg shadow-cyan-500/20"
            >
              SAVE CHANGES
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditEventModal;

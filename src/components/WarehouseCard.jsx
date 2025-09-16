import { MapPin, IndianRupee, Warehouse, Ruler, Building2, Calendar, Scaling, Truck } from 'lucide-react';

const iconMap = {
  'TYPE': <Warehouse className="w-4 h-4 text-slate-400" />,
  'CITY': <MapPin className="w-4 h-4 text-slate-400" />,
  'STATE': <MapPin className="w-4 h-4 text-slate-400" />,
  'AREA': <Ruler className="w-4 h-4 text-slate-400" />,
  'CONSTRUCTION': <Building2 className="w-4 h-4 text-slate-400" />,
  'AVAILABLE': <Calendar className="w-4 h-4 text-slate-400" />,
  'SPACES': <Scaling className="w-4 h-4 text-slate-400" />,
  'RATE': <IndianRupee className="w-4 h-4 text-slate-400" />,
  'DOCKS': <Truck className="w-4 h-4 text-slate-400" />,
};

export function WarehouseCard({ warehouseString }) {
  const details = warehouseString.split(',').map(part => {
    const [key, ...value] = part.split(':');
    return { key: key.trim(), value: value.join(':').trim() };
  });

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 shadow-lg hover:shadow-xl hover:border-slate-600 transition-all duration-300">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 pb-4">
        {details.map(({ key, value }) => {
          if (!key || !value || key === 'ID') return null;

          return (
            <div key={key} className="flex items-center gap-3">
              <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
                {iconMap[key.toUpperCase()] || <span className="text-slate-500 text-lg font-mono">?</span>}
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{key}</p>
                <p className="text-slate-50 text-base font-semibold">{value}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="pt-4 border-t border-slate-700 text-right text-xs text-slate-500 font-mono">
        ID: {details.find(d => d.key === 'ID')?.value || 'N/A'}
      </div>
    </div>
  );
}
import React from 'react';

const ROW_HEIGHT = 156;
const NODE_Y = 22;
const statusOf = station => station.status === 'Hoạt động'
  ? { color: '#10b981', glow: '0 0 0 5px #d1fae5, 0 0 14px #34d399', text: 'text-emerald-700' }
  : station.status === 'Bảo trì'
    ? { color: '#fbbf24', glow: '0 0 0 5px #fef3c7, 0 0 14px #fbbf24', text: 'text-amber-700' }
    : { color: '#94a3b8', glow: '0 0 0 5px #e2e8f0', text: 'text-slate-600' };

// Chia tuyến thành các hàng liên tiếp, đảo chiều hàng lẻ để tạo đường gấp khúc.
export function routeLayout(stations, columns) {
  const width = columns * 100;
  const height = Math.max(1, Math.ceil(stations.length / columns)) * ROW_HEIGHT;
  const points = stations.map((station, index) => {
    const row = Math.floor(index / columns);
    const slot = index % columns;
    const column = row % 2 ? columns - 1 - slot : slot;
    return { station, index, row, x: column * 100 + 50, y: row * ROW_HEIGHT + NODE_Y };
  });
  const path = points.map((point, index) => {
    if (!index) return `M ${point.x} ${point.y}`;
    const prev = points[index - 1];
    if (point.row === prev.row) return `L ${point.x} ${point.y}`;
    // Đi vòng ngoài nhãn ga khi chuyển sang hàng tiếp theo.
    const edge = prev.row % 2 ? 5 : width - 5;
    return `L ${edge} ${prev.y} L ${edge} ${point.y} L ${point.x} ${point.y}`;
  }).join(' ');
  return { width, height, points, path };
}

function MapDiagram({ stations, columns, matches, className }) {
  const { width, height, points, path } = routeLayout(stations, columns);
  return <div className={className}>
    <div className="relative" style={{ height }}>
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <path d={path} fill="none" stroke="#dbeafe" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d={path} fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {points.map(({ station, x, y, index }) => {
        const status = statusOf(station);
        const matched = matches(station);
        return <div key={station.id} className={`absolute text-center ${matched ? '' : 'opacity-30'}`} style={{ top: y - 7, left: `${x / width * 100}%`, width: `${84 / width * 100}%`, transform: 'translateX(-50%)' }}>
          <span className="relative block mx-auto w-3.5 h-3.5 rounded-full border-2 border-white" style={{ backgroundColor: status.color, boxShadow: status.glow }} aria-hidden="true" />
          <div className="mt-3 text-xs sm:text-sm leading-tight font-extrabold text-slate-900 break-words" title={station.name}>{station.name}</div>
          <p className={`mt-1 text-[11px] font-bold ${status.text}`}>{station.status}</p>
          <p className="mt-1 text-[10px] text-slate-500">{station.hours}</p>
          <p className="mt-1 text-[10px] font-semibold text-blue-700">{index === 0 ? 'Ga đầu tuyến' : index === stations.length - 1 ? 'Ga cuối tuyến' : `Ga ${index + 1}`}</p>
        </div>;
      })}
    </div>
  </div>;
}

const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

export default function RouteStationsMap({ stations = [], searchQuery = '' }) {
  // API trả danh sách không gồm ga đã xóa, theo position. Giữ thứ tự API nếu thiếu position.
  const sorted = stations.every(s => Number.isFinite(s.position)) ? [...stations].sort((a, b) => a.position - b.position) : stations;
  const q = normalize(searchQuery);
  const matches = s => !q || normalize(s.name).includes(q) || normalize(s.id).includes(q);
  const active = sorted.filter(s => s.status === 'Hoạt động').length;
  const maintenance = sorted.filter(s => s.status === 'Bảo trì').length;
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-slate-600">
      <span className="font-bold text-slate-900">{sorted.length} nhà ga</span>
      <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500" style={{boxShadow:'0 0 0 4px #d1fae5'}} /> Hoạt động ({active})</span>
      <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-amber-400" style={{boxShadow:'0 0 0 4px #fef3c7'}} /> Bảo trì ({maintenance})</span>
      <span className="text-slate-500">Tự cập nhật theo dữ liệu nhà ga</span>
    </div>
    {sorted.length ? <div className="rounded-3xl border border-slate-200 bg-slate-50 p-3 sm:p-5">
      <MapDiagram stations={sorted} columns={2} matches={matches} className="md:hidden" />
      <MapDiagram stations={sorted} columns={4} matches={matches} className="hidden md:block" />
    </div> : <p className="text-sm text-slate-500 py-4">Chưa có nhà ga trên tuyến.</p>}
    {q && <p role="status" className="text-sm text-slate-500">{sorted.filter(matches).length ? `Tìm thấy ${sorted.filter(matches).length} ga. Các ga khác được làm mờ để giữ nguyên sơ đồ tuyến.` : 'Không tìm thấy nhà ga phù hợp.'}</p>}
  </div>;
}

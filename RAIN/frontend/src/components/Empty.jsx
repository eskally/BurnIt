import { Smartphone } from 'lucide-react';

export default function Empty({ title = 'Še ni vadb', text = 'Začni vadbo v mobilni aplikaciji BurnIt in tukaj se bo prikazala statistika.', Icon = Smartphone, children }) {
  return (
    <div className="empty">
      <div className="icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

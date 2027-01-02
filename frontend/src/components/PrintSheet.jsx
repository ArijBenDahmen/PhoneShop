import { createPortal } from 'react-dom'

// contenu réservé à l'impression : posé hors de l'application, il s'imprime seul
export default function PrintSheet({ children }) {
  return createPortal(<div className="print-sheet">{children}</div>, document.body)
}

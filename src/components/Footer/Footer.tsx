import './styles.css';

/**
 * Подвал сайта.
 *
 * Показывает копирайт с текущим годом, вычисляемым при рендере.
 *
 * @returns {JSX.Element} Разметка подвала.
 */
export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__wrapper">
          <p className="footer__copyright-p main-text-shadow">© {currentYear}</p>
        </div>
      </div>
    </footer>
  );
}

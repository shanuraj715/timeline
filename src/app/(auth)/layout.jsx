import styles from "./layout.module.scss";

export default function AuthLayout({ children }) {
  return (
    <div className={styles.page}>
      <div aria-hidden className={styles.glow} />
      {children}
    </div>
  );
}

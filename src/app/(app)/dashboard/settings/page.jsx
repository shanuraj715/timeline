import styles from "./page.module.scss";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Settings</h1>
      <p className={styles.subtitle}>More account settings are coming soon.</p>
    </div>
  );
}

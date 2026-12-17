/**
 * a temporary home page. it replaces the scaffold welcome page until the real landing page (F36) is built in this chat.
 * it has no <main> of its own, because the root layout already gives the only <main> element.
 * export default tells next.js "this is the page for the address /".
 */
export default function Home() {
  return (
    <div style={{ padding: "32px 16px" }}>
      <h1>StudyCircle</h1>
      <p>The landing page comes here.</p>
    </div>
  );
}
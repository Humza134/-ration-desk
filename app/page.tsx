import Families from "./families";
import Stock from "./stock";

export default function Home() {
  return (
    <main>
      <h1>Ration Desk</h1>
      <nav aria-label="Ration Desk">
        <a href="#families">Families</a>{" · "}<a href="/stock">Stock</a>
      </nav>
      <section id="families" aria-label="Families">
        <Families />
      </section>
      <Stock />
    </main>
  );
}

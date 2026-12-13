import Stock from "../stock";

export default function StockPage() {
  return (
    <main>
      <h1>Ration Desk</h1>
      <nav aria-label="Ration Desk">
        <a href="/#families">Families</a>
      </nav>
      <Stock />
    </main>
  );
}

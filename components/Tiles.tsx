type TileProps = {
  label: string;
  selected?: boolean;
  onClick?: () => void;
};
export function Tile({ label, selected, onClick }: TileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tile w-full text-left ${selected ? 'selected' : ''}`}
      aria-pressed={selected}
    >
      <div className="icon" />
      <div className="text-lg font-semibold">{label}</div>
    </button>
  );
}

import { useGame, type GameID } from '../../hooks/useGame';
import { useGameAvailability } from '../../hooks/useGameAvailability';
import { SegmentedControl } from '../ui/SegmentedControl';

const GAMES: { id: GameID; label: string }[] = [
  { id: 'fpl',  label: 'FPL'  },
  { id: 'wcf',  label: 'WCF'  },
  { id: 'uclf', label: 'UCLF' },
];

export function GameSwitcher() {
  const { game, setGame } = useGame();
  const availability = useGameAvailability();

  return (
    <SegmentedControl
      label="Game"
      size="sm"
      value={game}
      onChange={setGame}
      options={GAMES.map(({ id, label }) => ({
        value: id,
        label,
        disabled: !availability[id],
        title: availability[id] ? undefined : `${label} — no data available`,
      }))}
    />
  );
}

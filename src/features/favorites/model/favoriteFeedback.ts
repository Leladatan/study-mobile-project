export type FavoriteConfirmedEvent = {
  id: string;
  requestId: string;
  added: boolean;
};

type Listener = (event: FavoriteConfirmedEvent) => void;

const listeners = new Set<Listener>();

export function subscribeFavoriteConfirmed(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitFavoriteConfirmed(event: FavoriteConfirmedEvent): void {
  for (const listener of Array.from(listeners)) {
    listener(event);
  }
}

import { Navigate, Outlet, useLocation } from 'react-router';
import { FullPageMessage } from '../../shared/ui/FullPageMessage';
import { useCustomContent, useNpcs } from '../admin/api';
import { useMe } from './api';

/** Only for logged-in accounts; otherwise redirect to /login. */
export function RequireAuth() {
  const me = useMe();
  const location = useLocation();
  // Admin-made items/abilities (request #41) must be known before any game screen renders.
  const custom = useCustomContent(!!me.data);
  // Request #179: and the NPCs (database) — names, places, caravans on the map.
  const npcs = useNpcs(!!me.data);
  if (me.isPending || (me.data && (custom.isPending || npcs.isPending)))
    return <FullPageMessage>Loading…</FullPageMessage>;
  if (me.isError)
    return (
      <FullPageMessage spinner={false}>
        Cannot reach the server. Please try again shortly.
      </FullPageMessage>
    );
  if (!me.data) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Only for guests; logged-in accounts go straight back into the game. */
export function GuestOnly() {
  const me = useMe();
  if (me.isPending) return <FullPageMessage>Loading…</FullPageMessage>;
  if (me.data) return <Navigate to="/" replace />;
  return <Outlet />;
}

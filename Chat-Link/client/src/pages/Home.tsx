import { Redirect } from "wouter";
import Chat from "./Chat";

// The Home component just renders the Chat component with no friend selected
// This will show the sidebar + "Pick a friend" state on desktop
// Or just the sidebar on mobile
export default function Home() {
  return <Chat />;
}

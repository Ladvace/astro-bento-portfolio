import { type JSX, Show, createSignal } from "solid-js";
import { track } from "../../lib/analytics";

type Props = {
  children?: JSX.Element;
  class?: string;
};

function Tooltip(props: Props) {
  const [isVisible, setIsVisible] = createSignal(false);
  const [clickCount, setClickCount] = createSignal<number>(0);

  const messages = [
    "Hi there!",
    "Clicked again?",
    "Still here?",
    "Persistent, aren't you?",
    "What's up?",
    "Again? Really?",
    "You're curious!",
    "Not cool!",
    "Give it a break!",
    "That's annoying!",
    "Hands off!",
    "No more clicks!",
    "Seriously?!",
    "Ouch! That hurts!",
    "You're persistent!",
    "Why the curiosity?",
    "I'm getting tired!",
    "I'm bored!",
    "Enough's enough!",
    "Find another hobby!",
    "Stop, please!",
    "Okay, last one!",
    "That's it, I'm done!",
  ];

  const currentMessage = () =>
    messages[Math.min(clickCount(), messages.length - 1)];

  return (
    <div class={`h-full relative inline-block ${props.class ?? ""}`}>
      <div
        class="h-full"
        onPointerDown={() => {
          setIsVisible(!isVisible());
          if (!isVisible()) return;
          setClickCount((count) => count + 1);
          if (clickCount() === 1 || clickCount() === messages.length)
            track("easter-egg", { clicks: clickCount() });
        }}
        onPointerUp={() => setIsVisible(false)}
      >
        {props.children}
      </div>

      <Show when={isVisible()}>
        <div class="tt-shell absolute left-1/2 -translate-x-1/2 -translate-y-26 mt-1 z-10">
          <div class="tt--ns w-auto max-h-[70px] p-2 bg-black text-white text-center rounded-lg shadow-custom shadow-primary-500 border border-primary-500 whitespace-normal after:content-[''] after:block after:rotate-45 after:w-4 after:h-4 after:shadow-custom after:shadow-primary-500 after:absolute after:-bottom-2 after:-translate-x-1/2 after:left-1/2 after:bg-black after:z-20">
            <p class="w-max">{currentMessage()}</p>
          </div>
        </div>
      </Show>
    </div>
  );
}

export default Tooltip;

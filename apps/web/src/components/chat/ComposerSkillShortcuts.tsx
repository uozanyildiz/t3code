import type { ServerProviderSkill } from "@t3tools/contracts";
import { CameraIcon, type LucideIcon } from "lucide-react";

import { PullRequestGlyph } from "../pullRequest/pullRequestIcons";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

const SKILL_SHORTCUTS: ReadonlyArray<{ readonly skill: string; readonly icon: LucideIcon }> = [
  { skill: "deliver", icon: PullRequestGlyph.pullRequest },
  { skill: "ptp-shots", icon: CameraIcon },
];

/** Footer buttons that start the prompt with a skill mention, shown only where the skill exists. */
export function ComposerSkillShortcuts(props: {
  readonly skills: ReadonlyArray<ServerProviderSkill>;
  readonly onInsertSkill: (skillName: string) => void;
}) {
  const available = SKILL_SHORTCUTS.filter(({ skill }) =>
    props.skills.some(
      (candidate) =>
        candidate.name === skill && candidate.enabled && candidate.userInvocable !== false,
    ),
  );
  if (available.length === 0) return null;
  return (
    <div data-chat-composer-skill-shortcuts="true" className="me-2 flex items-center gap-0.5">
      {available.map(({ skill, icon: Icon }) => (
        <SharedTooltipTrigger
          key={skill}
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              // Keeps the editor's selection so the mention lands in the focused composer.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => props.onInsertSkill(skill)}
              aria-label={`$${skill}`}
            />
          }
          label={`$${skill}`}
        >
          <Icon />
        </SharedTooltipTrigger>
      ))}
    </div>
  );
}

<script lang="ts">
    import { ArrowRight, CalendarDays, CircleAlert, FlaskConical, Info, RotateCcw } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { localDate } from "../workforce/workforce.model";
    import { calendarDates, planCoverage, summarizeCoverage } from "./coverage.model";

    const workforce = getWorkforce();
    let startDate = $state(localDate());
    let horizon = $state(7);
    let target = $state(75);
    let includePending = $state(true);
    let department = $state<number | "all">("all");
    let selected = $state<{ teamId: number; date: string } | null>(null);

    let dates = $derived(calendarDates(startDate, horizon));
    let allTeams = $derived(planCoverage(workforce.data, dates, target, includePending));
    let teams = $derived(department === "all" ? allTeams : allTeams.filter(team => team.id === department));
    let summary = $derived(summarizeCoverage(teams));
    let selectedTeam = $derived(
        teams.find(team => team.id === selected?.teamId && team.days.some(day => day.date === selected?.date))
        ?? teams.find(team => team.days.some(day => day.scenarioGap > day.baselineGap))
        ?? teams.find(team => team.days.some(day => day.scenarioGap > 0))
        ?? teams[0]
    );
    let selectedDay = $derived(
        selectedTeam?.days.find(day => day.date === selected?.date)
        ?? selectedTeam?.days.find(day => day.scenarioGap > day.baselineGap)
        ?? selectedTeam?.days.find(day => day.scenarioGap > 0)
        ?? selectedTeam?.days[0]
    );

    const formatter = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
    function reset() {
        startDate = localDate();
        horizon = 7;
        target = 75;
        includePending = true;
        department = "all";
        selected = null;
    }
</script>

<svelte:head><title>Coverage Lab · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Coverage Lab" description="Explore planned team availability before making leave decisions.">
        <Button variant="outline" onclick={reset}><RotateCcw size={15} /> Reset scenario</Button>
    </PageHeading>

    <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5">
            <div class="flex items-start gap-3">
                <div class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><FlaskConical size={20} /></div>
                <div>
                    <h2 class="font-semibold">What-if planning</h2>
                    <p class="mt-1 text-sm text-muted-foreground">Compare approved leave with a hypothetical pending-leave scenario.</p>
                </div>
            </div>
            <span class="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs text-primary">Read-only simulation</span>
        </div>
        <div class="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
            <div class="space-y-2">
                <label for="coverage-start" class="text-xs font-medium text-muted-foreground">Start date</label>
                <Input id="coverage-start" type="date" bind:value={startDate} />
            </div>
            <div class="space-y-2">
                <label for="coverage-horizon" class="text-xs font-medium text-muted-foreground">Planning window</label>
                <select id="coverage-horizon" bind:value={horizon} class="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value={7}>7 days</option><option value={14}>14 days</option></select>
            </div>
            <div class="space-y-2">
                <label for="coverage-department" class="text-xs font-medium text-muted-foreground">Department</label>
                <select id="coverage-department" bind:value={department} class="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="all">All departments</option>{#each workforce.departments as team (team.id)}<option value={team.id}>{team.name}</option>{/each}</select>
            </div>
            <div class="space-y-2">
                <label for="coverage-target" class="text-xs font-medium text-muted-foreground">Minimum planned coverage</label>
                <select id="coverage-target" bind:value={target} class="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">{#each [50, 60, 75, 80, 100] as percent (percent)}<option value={percent}>{percent}% of roster</option>{/each}</select>
            </div>
        </div>
        <label class="flex cursor-pointer items-center gap-3 border-t border-border px-5 py-4">
            <input type="checkbox" bind:checked={includePending} class="size-4 accent-primary" />
            <div><p class="text-sm font-medium">Simulate all pending requests</p><p class="text-xs text-muted-foreground">Changes only this scenario, never the actual requests.</p></div>
        </label>
    </section>

    {#if !dates.length}
        <p role="alert" class="rounded-xl border border-border bg-surface p-5 text-sm text-danger">Choose a valid start date.</p>
    {:else}
        <div class="grid gap-3 sm:grid-cols-3">
            <article class="rounded-xl border border-border bg-surface p-5">
                <p class="text-sm text-muted-foreground">Approved-only gaps</p>
                <p class="mt-2 text-3xl font-semibold tabular-nums">{summary.baselineGaps}</p>
                <p class="mt-2 text-xs text-muted-foreground">Team-days below target</p>
            </article>
            <article class="rounded-xl border border-primary/20 bg-surface p-5">
                <p class="text-sm text-muted-foreground">Scenario gaps</p>
                <div class="mt-2 flex items-baseline gap-2"><p class="text-3xl font-semibold tabular-nums">{summary.scenarioGaps}</p>{#if summary.additionalGapDays}<span class="text-sm text-amber-400">+{summary.additionalGapDays}</span>{/if}</div>
                <p class="mt-2 text-xs text-muted-foreground">{summary.affectedTeams} affected {summary.affectedTeams === 1 ? "team" : "teams"}</p>
            </article>
            <article class="rounded-xl border border-border bg-surface p-5">
                <p class="text-sm text-muted-foreground">Coverage shortfall</p>
                <p class="mt-2 text-3xl font-semibold tabular-nums">{summary.shortfallPersonDays}</p>
                <p class="mt-2 text-xs text-muted-foreground">Person-days below target</p>
            </article>
        </div>

        <section class="overflow-hidden rounded-xl border border-border bg-surface">
            <div class="flex flex-wrap items-start justify-between gap-3 p-5">
                <div><h2 class="font-semibold">Coverage map</h2><p class="mt-1 text-sm text-muted-foreground">Planned available / roster. Select a cell to inspect the calculation.</p></div>
                <div class="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span class="flex items-center gap-1.5"><span class="size-2 rounded-sm bg-primary"></span> At target</span>
                    <span class="flex items-center gap-1.5"><span class="size-2 rounded-sm bg-amber-400"></span> Below target</span>
                    <span class="flex items-center gap-1.5"><span class="size-2 rounded-sm bg-elevated"></span> No roster</span>
                </div>
            </div>
            <div class="overflow-x-auto border-t border-border">
                <table class="w-full border-separate border-spacing-1 px-3 pb-3 text-left text-sm">
                    <thead><tr><th scope="col" class="min-w-32 px-2 py-3 text-xs font-medium text-muted-foreground">Department</th>{#each dates as date (date)}<th scope="col" class="min-w-16 px-1 py-3 text-center text-xs font-normal text-muted-foreground"><span class="block">{formatter.format(new Date(date + "T00:00:00Z"))}</span><span class="font-medium text-foreground">{date.slice(5).replace("-", "/")}</span></th>{/each}</tr></thead>
                    <tbody>
                        {#each teams as team (team.id)}
                            <tr>
                                <th scope="row" class="px-2 py-2 font-medium">{team.name}</th>
                                {#each team.days as day (day.date)}
                                    <td class="p-0">
                                        <button type="button" aria-pressed={selectedTeam?.id === team.id && selectedDay?.date === day.date} aria-label={`${team.name}, ${day.date}, ${day.scenarioAvailable} of ${day.roster} available, ${day.roster === 0 ? "no roster" : day.scenarioGap > 0 ? "below target" : "at target"}`} onclick={() => selected = { teamId: team.id, date: day.date }} class="relative flex h-14 w-full min-w-16 flex-col items-center justify-center rounded-md border border-transparent text-xs tabular-nums transition-colors hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-foreground {day.roster === 0 ? 'bg-elevated text-muted-foreground' : day.scenarioGap > 0 ? 'bg-amber-400/15 text-amber-300' : 'bg-primary/10 text-primary'}">
                                            <span class="text-sm font-semibold">{day.roster ? `${day.scenarioAvailable}/${day.roster}` : "—"}</span>
                                            {#if day.roster}<span class="text-[10px]">{day.scenarioGap > 0 ? `−${day.scenarioGap}` : "OK"}</span>{/if}
                                        </button>
                                    </td>
                                {/each}
                            </tr>
                        {:else}<tr><td colspan={dates.length + 1} class="p-6 text-center text-muted-foreground">No departments to plan.</td></tr>{/each}
                    </tbody>
                </table>
            </div>
        </section>

        {#if selectedTeam && selectedDay}
            <section class="rounded-xl border border-border bg-surface p-5" aria-live="polite">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <div><p class="flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={14} /> {selectedDay.date}</p><h2 class="mt-2 text-lg font-semibold">{selectedTeam.name} · Calculation</h2></div>
                    {#if selectedDay.roster === 0}<span class="text-sm text-muted-foreground">No eligible roster</span>
                    {:else if selectedDay.scenarioGap > 0}<span class="flex items-center gap-2 text-sm text-amber-400"><CircleAlert size={16} /> {selectedDay.scenarioGap} below target</span>
                    {:else}<span class="text-sm text-primary">Meets planning target</span>{/if}
                </div>
                <div class="my-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {#each [{ label: "Roster", value: selectedDay.roster }, { label: "Approved away", value: selectedDay.approvedAway }, { label: includePending ? "Extra pending away" : "Pending excluded", value: includePending ? selectedDay.additionalPendingAway : 0 }, { label: "Planned available", value: selectedDay.scenarioAvailable }] as item (item.label)}
                        <div class="rounded-lg bg-background p-3"><p class="text-xs text-muted-foreground">{item.label}</p><p class="mt-1 text-xl font-semibold tabular-nums">{item.value}</p></div>
                    {/each}
                </div>
                <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <p class="text-sm text-muted-foreground">Target: {selectedDay.required} of {selectedDay.roster} people ({target}% rounded up).</p>
                    <a href="/leave" class="flex items-center gap-2 text-sm font-medium text-primary">Review leave requests <ArrowRight size={15} /></a>
                </div>
            </section>
        {/if}
    {/if}
    <details class="rounded-xl border border-border bg-surface px-5 py-4">
        <summary class="flex cursor-pointer items-center gap-2 text-sm font-medium"><Info size={16} /> Planning assumptions</summary>
        <div class="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">
            <p>Current non-inactive headcount is treated as constant. Approved leave is subtracted from the baseline; the scenario optionally subtracts additional pending leave. Overlap is counted once per person per calendar day.</p>
            <p>This is not an attendance forecast: work schedules, weekends, holidays, skills, travel, and actual attendance are not modeled. It evaluates team coverage, not individual employees, and does not recommend accepting or rejecting leave.</p>
        </div>
    </details>
</div>

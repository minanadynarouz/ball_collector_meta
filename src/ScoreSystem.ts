import {
    createSystem,
    DistanceGrabbable,
    PanelDocument,
    PanelUI,
    Pressed,
    UIKitDocument,
    UIKit,
} from "@iwsdk/core";
import { BallSpawnerSystem } from "./BallSpawnerSystem";

// Score when a distance-grabbable ball is pressed (trigger/button down)
export class ScoreSystem extends createSystem({
    grabbedBallsQuery: { required: [DistanceGrabbable, Pressed] },
    scorePanel: { required: [PanelUI, PanelDocument] },
}) {
    private score = 0;
    private countedBallIds = new Set<number>();
    private scoreText?: UIKit.Text;
    private timeRemaining = 0;

    init() {
        console.log("Score System initialized");

        // Expose score to world if needed
        // @ts-ignore
        this.world.__score = this.score;

        // Subscribe to panel qualification to get UIKit.Text reference
        this.queries.scorePanel.subscribe("qualify", (entity) => {
            const uiDoc = PanelDocument.data.document[entity.index] as UIKitDocument;
            if (!uiDoc) return;

            // Try to find score & restart elements in this panel document
            const text = uiDoc.getElementById("score-text") as UIKit.Text | undefined;
            let restartButton =
                (uiDoc.getElementById("restart") as UIKit.Text | undefined) ||
                // Fallback: try global DOM in case panel is mirrored there
                // @ts-ignore
                (globalThis.document?.getElementById("restart") as any | undefined);

            if (text && !this.scoreText) {
                // Store reference to score label in XR panel
                this.scoreText = text;
                this.scoreText.setProperties({ text: `Score: ${this.score}` });
                console.log("[ScoreSystem] Bound scoreText from panel query.");
            }

            if (restartButton) {
                restartButton.addEventListener("click", () => {
                    this.resetScore();
                    const spawnerSystem = this.world.getSystem(BallSpawnerSystem);
                    if (spawnerSystem) spawnerSystem.resetSpawner();
                });
            }
        });

        // Fallback: if for some reason the query never fires, scan all PanelDocuments once
        // to find any element with id="score-text".
        const docs = PanelDocument.data.document as (UIKitDocument | undefined)[];
        for (const doc of docs) {
            if (!doc) continue;
            const text = doc.getElementById("score-text") as UIKit.Text | undefined;
            if (text && !this.scoreText) {
                this.scoreText = text;
                this.scoreText.setProperties({ text: `Score: ${this.score}` });
                console.log("[ScoreSystem] Bound scoreText from fallback scan.");
            }

            const restartBtn = doc.getElementById("restart") as any | undefined;
            if (restartBtn && !restartBtn.__scoreRestartHooked) {
                restartBtn.__scoreRestartHooked = true;
                console.log("[ScoreSystem] restartButton bound from fallback scan.");

                const handler = () => {
                    console.log("[ScoreSystem] Restart clicked from panel (fallback).");
                    this.resetScore();
                    const spawnerSystem = this.world.getSystem(BallSpawnerSystem);
                    if (spawnerSystem) spawnerSystem.resetSpawner();
                };

                restartBtn.addEventListener("click", handler);
                restartBtn.addEventListener("pointerdown", handler);
            }
        }

        // Subscribe to grabbed balls
        this.queries.grabbedBallsQuery.subscribe("qualify", (entity) => {
            const ball = entity.object3D;
            if (
                !ball ||
                (ball.name !== "grabbable-ball" && ball.name !== "grabbable-ball-with-color")
            )
                return;

            const ballId = entity.index;
            if (this.countedBallIds.has(ballId)) return;

            this.countedBallIds.add(ballId);

            // Update score based on type
            this.score += ball.name === "grabbable-ball-with-color" ? 2 : 1;

            console.log("🎯 Ball grabbed! Score:", this.score, "scoreText bound:", !!this.scoreText);

            // Expose to world
            // @ts-ignore
            this.world.__score = this.score;



            // Update XR panel
            if (this.scoreText) {
                this.scoreText.setProperties({ text: `Score: ${this.score} ` });
            }

            // Optional: backward-compat callback
            // @ts-ignore
            if (this.world.__onScoreUpdate) {
                // @ts-ignore
                this.world.__onScoreUpdate(this.score);
            }
        });
    }

    // Reset score and counted balls
    public resetScore() {
        this.score = 0;
        this.countedBallIds.clear();

        // Update XR panel
        if (this.scoreText) {
            this.scoreText.setProperties({ text: `Score: ${this.score}` });
        }

        // Expose to world if needed
        // @ts-ignore
        this.world.__score = this.score;

        console.log("🔄 Score reset to 0");
    }
}

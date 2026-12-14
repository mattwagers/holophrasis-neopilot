// Holophrasis — feasibility pilot, round 1 (PCIbex / PennController)
// Files expected in chunk_includes/: study.csv, test.csv, practice_study.csv,
// practice_test.csv, feedback.html.  study.csv and test.csv carry a Group column (24 lists);
// PCIbex assigns one Group per participant via its counter.
//
// Per block: study (each sentence 3 x, self-paced: space to advance, 8 s max) -> test (prime -> pair).
// Keys: J = "these two words were in the same sentence", F = "they were not".

PennController.ResetPrefix(null);
DebugOff();

// Prolific ID: the Prolific study URL should end with ?id={{%PROLIFIC_PID%}} (lab convention).
Header( /* void */ ).log("PROLIFIC_ID", GetURLParameter("id"));
SetCounter("counter");   // advance the list counter at the start, so concurrent participants get different lists

const N_BLOCKS = 4;   // must match the lists built by materials/build_round1.R
const PROLIFIC_COMPLETION_URL = "https://app.prolific.com/submissions/complete?cc=XXXXXXX"; // TODO: real code
const BIG = { "font-size": "30px", "font-family": "Helvetica, Arial, sans-serif" };
const MID = { "font-size": "20px", "font-family": "Helvetica, Arial, sans-serif", "max-width": "720px", "line-height": "1.5" };
const CENTER = ["center at 50vw", "middle at 45vh"];

// ---- sequence --------------------------------------------------------------------------------
let blockSeq = [];
for (let b = 1; b <= N_BLOCKS; b++) {
  blockSeq.push("study_intro-" + b, "study-" + b, "test_intro-" + b, "test-" + b, "break-" + b);
}
Sequence("counter", "setup", "consent", "instructions", "pstudy_intro", "pstudy",
         "ptest_intro", "ptest", "start", ...blockSeq, "feedback", "send", "end");

// Key reminder shown at the bottom of the screen throughout every test trial.
const KEYS_HTML = "<span style='color:#555'><b>F</b> = not in the same sentence &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <b>J</b> = same sentence</span>";
const keysReminder = () => newText("keys", KEYS_HTML).css(MID).print("center at 50vw", "bottom at 92vh");

// Self-paced study presentation: sentence stays up until SPACE (accepted after 1 s) or 8 s; viewing time logged.
const STUDY_MIN = 1000, STUDY_MAX = 8000;
const studyTrial = (label, text) => [
  newVar("studyRT").global().set(v => Date.now()),
  newText("sent", text).css(BIG).print(...CENTER),
  newTimer("min", STUDY_MIN).start().wait(),
  newText("adv", "<span style='color:#888'>Press SPACE for the next sentence</span>").css(MID).print("center at 50vw", "bottom at 92vh"),
  newTimer("max", STUDY_MAX - STUDY_MIN).start(),
  newKey("next", " ").log("first").callback(getTimer("max").stop()),
  getTimer("max").wait(),
  getVar("studyRT").set(v => Date.now() - v),
  getText("sent").remove(), getText("adv").remove(),
  newTimer("isi", 400).start().wait()
];

// ---- helpers ---------------------------------------------------------------------------------
const screen = (label, html, key = " ") => newTrial(label,
  newText("msg", html).css(MID).center().print(),
  newText("go", "<p style='color:#666'>Press the space bar to continue.</p>").css(MID).center().print(),
  newKey("k", key).wait()
);

// Count window blurs (participant switched tab/app); logged on every test trial.
newTrial("setup",
  newFunction(() => { window.__blurs = 0; window.addEventListener("blur", () => { window.__blurs++; }); }).call()
);

newTrial("consent",
  newHtml("consent_text", "<div style='max-width:720px'><h3>Consent</h3><p>[UCSC IRB consent text goes here.]</p></div>").print(),
  newButton("agree", "I agree to take part").center().print().wait()
);

screen("instructions",
  "<h3>Remembering sentences</h3>" +
  "<p>In this study you will read short sentences made of <b>made-up words</b>, like <i>Blickly wugs piv daxes.</i> " +
  "Each sentence appears three times. Read it, try to remember it, and press the <b>space bar</b> when you are ready for the next one.</p>" +
  "<p>After each set of sentences there is a memory test. On each test trial " +
  "you will first see one word in CAPITALS. <b>Just read it; you do not need to respond to it.</b> Then two words appear.</p>" +
  "<p>Press <b>J</b> if the two words appeared <b>in the same sentence</b>. Press <b>F</b> if they did not.</p>" +
  "<p>Please respond as quickly and accurately as you can, and please do not write anything down. " +
  "First, a short practice with real English words.</p>");

// ---- practice ----------------------------------------------------------------------------------
screen("pstudy_intro", "<p><b>Practice.</b> Read and remember these four sentences. Each appears three times; press SPACE to move on.</p>");
Template("practice_study.csv", row => newTrial("pstudy", ...studyTrial("pstudy", row.text)));
screen("ptest_intro", "<p>Now the memory test. Read the word in CAPITALS, then press <b>J</b> if the two words were in the same sentence and <b>F</b> if not. In practice you will get feedback.</p>");
Template("practice_test.csv", row => newTrial("ptest",
  keysReminder(),
  newText("fix", "+").css(BIG).print(...CENTER), newTimer("t1", 750).start().wait(), getText("fix").remove(),
  newText("prime", row.prime).css(BIG).print(...CENTER), newTimer("t2", 1000).start().wait(), getText("prime").remove(),
  newText("pair", row.w1 + "&nbsp;&nbsp;&nbsp;&nbsp;" + row.w2).css(BIG).print(...CENTER),
  newKey("resp", "FJ").wait(),
  getText("pair").remove(),
  getKey("resp").test.pressed(row.correct)
    .success(newText("fb", "Correct!").css(MID).color("green").print(...CENTER))
    .failure(newText("fb", row.correct == "J" ? "Those words <b>were</b> in the same sentence." :
                                               "Those words were <b>not</b> in the same sentence.").css(MID).color("firebrick").print(...CENTER)),
  newTimer("fbt", 1500).start().wait()
));
screen("start", "<p>That's the end of the practice. The real study has <b>" + N_BLOCKS + " sets</b> of made-up sentences. " +
  "Some sets are shorter than others. Take a short break between sets if you need one.</p>");

// ---- experimental blocks -----------------------------------------------------------------------
for (let b = 1; b <= N_BLOCKS; b++) {
  screen("study_intro-" + b, "<p><b>Set " + b + " of " + N_BLOCKS + ".</b> Read and remember the sentences.</p>");
  screen("test_intro-" + b, "<p>Memory test: <b>J</b> = same sentence, <b>F</b> = not the same sentence.</p>");
  screen("break-" + b, b < N_BLOCKS ? "<p>End of set " + b + ". Take a short break if you like.</p>" : "<p>That was the last set.</p>");
}

Template("study.csv", row => newTrial("study-" + row.block,
  ...studyTrial("study", row.text)
).log("studyRT", getVar("studyRT")).log("Group", row.Group).log("block", row.block).log("sid", row.sid)
 .log("pass", row.pass).log("pos", row.pos).log("frame", row.frame).log("text", row.text));

Template("test.csv", row => newTrial("test-" + row.block,
  keysReminder(),
  newText("fix", "+").css(BIG).print(...CENTER), newTimer("t1", 750).start().wait(), getText("fix").remove(),
  newText("prime", row.prime).css(BIG).print(...CENTER), newTimer("t2", 1000).start().wait(), getText("prime").remove(),
  newVar("RT").global().set(v => Date.now()),
  newText("pair", row.w1 + "&nbsp;&nbsp;&nbsp;&nbsp;" + row.w2).css(BIG).print(...CENTER),
  newTimer("deadline", 5000).start(),
  newKey("resp", "FJ").log("first").callback(getTimer("deadline").stop()),
  getTimer("deadline").wait(),
  getVar("RT").set(v => Date.now() - v),
  getText("pair").remove(),
  getKey("resp").test.pressed().failure(
    newText("slow", "Too slow — please try to answer a little faster.").css(MID).print(...CENTER),
    newTimer("slowt", 1200).start().wait(), getText("slow").remove()),
  newVar("blurs").global().set(v => window.__blurs),
  newTimer("iti", 500).start().wait()
).log("Group", row.Group).log("block", row.block).log("list_length", row.list_length)
 .log("trial", row.trial).log("test", row.test).log("prime_cond", row.prime_cond).log("role", row.role)
 .log("prime", row.prime).log("w1", row.w1).log("w2", row.w2).log("correct", row.correct)
 .log("RT", getVar("RT")).log("blurs", getVar("blurs")));

SendResults("send");

// ---- feedback and end ---------------------------------------------------------------------------
newTrial("feedback",
  newHtml("fbform", "feedback.html").log().print(),
  newButton("submit", "Submit").center().print()
    .wait(getHtml("fbform").test.complete().failure(getHtml("fbform").warn()))
);

newTrial("end",
  newText("bye", "<p>Thank you! Your responses have been saved.</p><p><a href='" + PROLIFIC_COMPLETION_URL +
          "' target='_blank'>Click here to return to Prolific and confirm your participation.</a></p>").css(MID).center().print(),
  newButton("void").wait()   // stays on this screen
);

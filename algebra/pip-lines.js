// Each set is decoded on first use. Cue times and durations are in seconds.
(() => {
  const clips = {};
  {
    const file = "./audio/cheer.mp3";
    clips.hello = [file, 0.160, 3.550, "Hi! I’m Pip the fox. Let’s play with some math!"];
    clips.fantastic = [file, 3.890, 1.050, "Fantastic!"];
    clips.wow = [file, 5.120, 1.660, "Wow! You got it!"];
    clips.nice = [file, 6.960, 1.310, "Nice work!"];
    clips.yes = [file, 8.450, 1.700, "Yes! That’s it!"];
    clips.proud = [file, 10.330, 2.760, "You stuck with it, and you got it!"];
    clips.retry = [file, 13.270, 2.540, "Not quite. Let’s try again."];
    clips.slow = [file, 15.990, 3.030, "Take your time. We can do this together."];
    clips.clue = [file, 19.200, 2.980, "Hmm. Let’s look for a clue."];
    clips.win = [file, 22.360, 3.300, "You did it! My tail’s doing a happy dance!"];
  }
  {
    const file = "./audio/effects.mp3";
    clips.snap = [file, 0.160, 0.200, ""];
    clips.sparkle = [file, 0.540, 2.310, ""];
    clips.bob = [file, 3.030, 0.350, ""];
    clips.prize = [file, 3.560, 1.850, ""];
  }
  {
    const file = "./audio/example.mp3";
    clips.demoGroup = [file, 0.160, 5.370, "See that bar? It means divide by the whole group, x minus five."];
    clips.demoFork = [file, 5.710, 6.820, "Now six multiplies the group. Want to divide both sides by six, or multiply each part inside?"];
    clips.demoDivide = [file, 12.710, 5.080, "Forty-eight divided by six is eight. So the whole group is worth eight."];
    clips.demoAdd = [file, 17.970, 4.520, "How do we undo minus five? Add five to both sides."];
    clips.demoSum = [file, 22.670, 3.990, "Eight plus five makes thirteen. There’s our x!"];
    clips.demoSpread = [file, 26.840, 5.630, "Six times x, minus six times five. That’s six x minus thirty."];
    clips.demoThirty = [file, 32.650, 4.770, "Add thirty to both sides. Forty-eight plus thirty makes seventy-eight."];
    clips.demoOne = [file, 37.600, 4.740, "Six copies of x make seventy-eight. Divide by six to find one."];
    clips.demoCheck = [file, 42.520, 6.000, "Try thirteen in the group. Thirteen minus five is eight, and forty-eight divided by eight is six!"];
    clips.demoTurn = [file, 48.700, 4.180, "Both ways work! Now try your puzzle with the new numbers."];
  }
  {
    const file = "./audio/moves.mp3";
    clips.group = [file, 0.160, 5.730, "Think of the parentheses as a little bag. Drag the whole bag across the equals sign."];
    clips.forms = [file, 6.070, 4.880, "The division sign, the slash, and the fraction bar all mean divide."];
    clips.fork = [file, 11.130, 5.600, "Two ways to go! Divide both sides, or multiply each part inside the parentheses."];
    clips.balance = [file, 16.910, 4.870, "Think of a balance. Whatever you do to one side, do to the other."];
    clips.divide = [file, 21.960, 2.420, "Divide both sides by the same number."];
    clips.add = [file, 24.560, 4.070, "To undo subtraction, add the same amount to both sides."];
    clips.subtract = [file, 28.810, 4.090, "To undo addition, take the same amount off both sides."];
    clips.multiply = [file, 33.080, 4.790, "Multiplying both sides by the whole group undoes the division."];
    clips.distribute = [file, 38.050, 4.520, "The number outside multiplies each part inside. Keep the sign between them."];
    clips.last = [file, 42.750, 3.530, "Your turn! Work out the numbers and enter your answer."];
    clips.swap = [file, 46.460, 3.510, "We can read an equation either way. The sides still match!"];
  }
  {
    const file = "./audio/stories.mp3";
    clips.unknown = [file, 0.160, 4.750, "Read the last question. What are we trying to find? Let’s call that x."];
    clips.younger = [file, 5.090, 4.710, "Go back in time with Steve. If he’s x now, was he older or younger then?"];
    clips.copies = [file, 9.980, 4.320, "Give Anita a whole copy of Steve’s earlier age for each box."];
    clips.extra = [file, 14.480, 4.250, "Cover one matching box in each row. How many extra boxes do you see?"];
    clips.gap = [file, 18.910, 4.910, "They both have a birthday every year, so the gap between their ages stays the same!"];
    clips.lion = [file, 24.000, 4.730, "They start together. How much farther does the faster lion run in one hour?"];
    clips.dog = [file, 28.910, 4.910, "Julian keeps running, too. How much closer does his dog get in one second?"];
    clips.speed = [file, 34.000, 4.850, "They run the same way. Subtract their speeds to see how fast the gap changes."];
    clips.time = [file, 39.030, 4.390, "Each tick of the clock changes the gap by the same amount. Take x copies."];
    clips.apart = [file, 43.600, 3.630, "Look for the distance between the lions at the finish."];
    clips.catch = [file, 47.410, 4.220, "For the dog to catch up, it needs to make up Julian’s whole head start."];
    clips.check = [file, 51.810, 4.430, "Try your answer in the story. Does it make everything fit?"];
  }
  {
    const file = "./audio/fraction.mp3";
    clips.length = [file, 0.160, 4.180, "Trace the edges. Which side are we still missing a measurement for?"];
    clips.area = [file, 4.520, 4.410, "Width times length gives the area. That’s the space inside the rectangle."];
    clips.perimeter = [file, 9.110, 4.640, "Take a walk around the rectangle. Two widths and two lengths make the perimeter."];
    clips.half = [file, 13.930, 4.040, "One short edge and one long edge take you halfway around."];
    clips.mixed = [file, 18.150, 4.580, "Turn each whole into equal pieces. Now count the extra pieces, too."];
    clips.reciprocal = [file, 22.910, 4.590, "To divide by a fraction, flip just that fraction and multiply."];
    clips.cancel = [file, 27.680, 4.510, "Divide the top and bottom by the same number. The value stays the same."];
    clips.match = [file, 32.370, 4.250, "Before we add or subtract fractions, let’s make the pieces the same size."];
    clips.pieces = [file, 36.800, 3.930, "Put the pieces together. Do you have enough to make another whole?"];
    clips.chain = [file, 40.910, 4.840, "Keep the factors we multiply on top. Put the numbers we divide by underneath."];
    clips.order = [file, 45.930, 4.580, "I see division and subtraction. Let’s do the division first."];
    clips.fit = [file, 50.690, 3.890, "How many equal groups fit? That’s what division tells us."];
  }
  {
    const file = "./audio/basics.mp3";
    clips.fruit = [file, 0.160, 4.390, "Each matching picture hides the same number. Can you find it?"];
    clips.share = [file, 4.730, 3.740, "Take turns. Give each basket the same number of stars."];
    clips.one = [file, 8.650, 3.360, "How many are in just one basket?"];
    clips.letter = [file, 12.190, 4.450, "A letter can hide a number, just like a picture. Let’s get x on its own."];
    clips.put = [file, 16.820, 3.860, "Bring the apples together. How many are there in all?"];
    clips.left = [file, 20.860, 3.720, "Move the apples away. How many are left in the first tray?"];
    clips.times = [file, 24.760, 4.370, "The little dot means times. Count how many you have in all the equal groups."];
    clips.equal = [file, 29.310, 3.520, "Share them equally. How many go in each group?"];
    clips.gain = [file, 33.010, 1.730, "How many stay each minute?"];
    clips.start = [file, 34.920, 4.370, "We already have a head start. Take that away from the goal."];
    clips.fox = [file, 39.470, 4.470, "Imagine riding with the fox. Each minute, how much closer does the dog get?"];
    clips.compare = [file, 44.120, 4.000, "Divide the whole gap by the amount it changes each minute."];
    clips.combine = [file, 48.300, 3.300, "Slide the numbers together to work that part out."];
  }
  {
    const file = "./audio/picture.mp3";
    clips.width = [file, 0.160, 4.500, "Look at the short side. Which number tells us how wide the garden is?"];
    clips.inside = [file, 4.840, 4.850, "Now look inside. How many square feet does the garden cover?"];
    clips.trace = [file, 9.870, 4.590, "Pick a corner. Trace the edge until you get back to where you started."];
    clips.twin = [file, 14.640, 3.970, "Each side has a twin, right across the garden!"];
    clips.short = [file, 18.790, 3.770, "Double the width to count both short sides."];
    clips.long = [file, 22.740, 4.140, "Now double the length to count both long sides."];
    clips.same = [file, 27.060, 4.580, "We crossed out the same amount from each row. What’s left is the age gap."];
    clips.strips = [file, 31.820, 4.540, "Cover the part they both ran. See that extra bit? That’s the change in the gap."];
    clips.units = [file, 36.540, 4.350, "Follow the little squares. Each full square is one square foot."];
    clips.storyWords = [file, 41.070, 4.890, "Tap a colored piece of the equation. I’ll show you where it came from in the story."];
  }
  window.PipClips = clips;
})();

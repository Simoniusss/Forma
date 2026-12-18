export const samples = [
  {
    id: 'silence',
    title: 'The Geometry of Silence',
    category: 'Design',
    date: '2026-12-12',
    featured: true,
    excerpt:
      'How negative space shapes what we see, from the architecture of a room to the margins of a page.',
    markdown: `The first thing I drew was the arch. The first thing my teacher asked me to erase was the arch.

We were sitting on the landing of a stone staircase with a strip of water visible between two buildings. I had spent a good twenty minutes following the curve of a doorway with a pencil. The line was a little shaky, but I was pleased with it. My teacher leaned over my shoulder and put a thumb on the page.

“Draw the piece of sky that fits in there.”

## A piece of sky

The sky was an odd shape. It had a bite taken out of its lower left corner by a pine tree. The base tilted slightly where a distant ridge lifted out of the sea. Up at the top, the shape came to a much tighter curve than the arch in my drawing.

I put down one patch of blue pencil. The doorway reappeared, in much better proportion than before.

There is a practical reason to teach drawing this way. I have an idea of what a doorway looks like, and that idea keeps getting between my eyes and my hand. I have no such prior convictions about the shape of the sky between a pine tree and a wall.

> The empty part of a drawing is often the part we can see most clearly.

## An experiment in the margin

Take a sheet of paper and draw a small black square at its center. Now draw the same square on a second sheet, a finger’s width from the bottom edge.

The first square floats. The second seems to be settling under its own weight. The ink, the paper, and the dimensions of the square have stayed the same. All the movement is in the margins.

Try a third version. Place the square a hair’s breadth from the right edge. There is a faint but unmistakable tension in that last sliver of paper. I find myself wanting either to push the square away from the edge or to finish the job and slide it off.

A typesetter knows that sliver well. It is the gap between a heading and the last line of the paragraph above it. A few points too little and the heading looks like an afterthought to the paragraph it follows. Give it a little more air above than below and it gathers the next paragraph under its wing.

## A measure of quiet

Suppose a page has width $w$ and height $h$. Give it equal margins of width $m$. The fraction of the page left available for text is

$$
\\frac{(w-2m)(h-2m)}{wh}.
$$

On a square sheet, a margin of one tenth of the width leaves sixty-four percent of the surface for text. Double that margin and the text has just thirty-six percent. A modest movement at the edge has nearly halved the area in the middle.

The calculation tells me how much paper I have left. It cannot tell me where to put the square. For that I still need to pin the sheets up side by side, step back, and look.

Years later I found the drawing of the staircase in a box of loose papers. The blue was still bright. I could see a smudge where my hand had brushed the soft pencil, a few stray needles of pine, and, under the arch, the faint grey ghost of the line I had been so pleased with.`,
  },
  {
    id: 'wave',
    title: 'The Shape of a Wave',
    category: 'Mathematics',
    date: '2026-12-05',
    excerpt: 'How a handful of simple oscillations can draw a surprisingly intricate curve.',
    markdown: String.raw`Start with a point on the edge of a spinning wheel. Shine a light through the wheel onto a wall and watch the shadow of the point rise and fall. If you could pull a long strip of paper past the wall at a steady speed, the shadow would trace a sine wave.

## A second wheel

Give the point a little wheel of its own. Let this one turn three times as fast, with a radius one third as large. The height of the new point is a sum of two heights:

$$
y(t) = \sin t + \frac{1}{3}\sin(3t).
$$

At the top of the first wave, the second is at its lowest. A little earlier, the two waves are both positive. The peak flattens out and grows two small shoulders.

## Drawing a corner

Continue with odd multiples of the original speed, shrinking the radius each time. After a scale adjustment the recipe looks like this:

$$
f_N(t) = \frac{4}{\pi}\sum_{k=0}^{N-1}\frac{\sin((2k+1)t)}{2k+1}.
$$

Try drawing it with $N=1$, then $3$, then $20$. A square wave takes shape. There is a small overshoot near each jump. Add more wheels and the overshoot moves closer to the jump, stubbornly keeping much of its height.

That little ridge is my favorite part of the drawing. In a picture almost entirely made of straight lines, it gives away the circles that made it.`,
  },
  {
    id: 'type',
    title: 'Inside a Letterform',
    category: 'Design',
    date: '2026-11-24',
    excerpt: 'A closer look at the small decisions hidden inside a lowercase a.',
    markdown: `Enlarge a lowercase **a** until it fills the screen. Put a piece of tracing paper over it. Trace the white space enclosed by the bowl and lift the paper away.

What shape have you drawn? In the typeface on my desk it looks like a drop of water resting on its side. One end is almost round. The other curls up into a corner, as if caught on a tiny hook.

## Follow the ink

The white space inside a letter is called a *counter*. Its shape tells you where the designer wanted the stroke to swell and where they let it thin out.

Try the same exercise with three faces:

- A heavy sans serif, the kind you might see on a station sign.
- The serif face of a well-thumbed paperback.
- Your own handwriting, at the speed you use for a shopping list.

Now reduce the three drawings to the size of a line of print. The hook is gone. The difference in the amount of light coming through each shape is still there.

When I choose a face for a long piece of writing, I like to print a whole page and leave it at the far end of the table. From my chair I can barely read a word. It is an excellent distance for judging the color of a paragraph.`,
  },
  {
    id: 'pine',
    title: 'A Walk Without a Map',
    category: 'Notes',
    date: '2026-11-16',
    excerpt: 'Field notes on getting a little lost and learning the contours of a familiar valley.',
    markdown: `I took the left fork because I could hear water. Ten minutes later the path ended at a fence, a broken stile, and a view I had never seen of a hill I thought I knew by heart.

On the map the hill is a stack of nested brown loops. From here it was three planes of green, each a little paler than the last.

## Things I wrote down

1. The river is louder under the trees.
2. On this side of the valley the pines lean uphill.
3. Two hills that look like neighbors from the bridge have a whole farm between them.

I spent half an hour drawing the outline of the ridge. A cloud passed. The farm disappeared in shadow and the two hills joined up again.

By the time I reached the fork on the way home I could hear the water from both paths. I stood there a moment, trying to remember which sound I had followed.`,
  },
  {
    id: 'orbit',
    title: 'A Small Machine for Orbits',
    category: 'Code',
    date: '2026-11-02',
    excerpt: 'A few lines of code to turn the motion of a circle into an ellipse.',
    markdown: `The simplest way I know to draw an ellipse is to draw a circle and squeeze the page. A program can do the squeezing one point at a time.

~~~js
function orbit(t, a, b) {
  return [a * Math.cos(t), b * Math.sin(t)]
}
~~~

Set both radii to 100 and step through a full turn. Then halve the second radius. The path keeps its width and loses half its height.

## Where the model stops

A dot moving along this curve in equal steps of $t$ is a useful drawing tool. It makes a poor planet. For one thing, a sun at the center of the drawing would need to move to a focus. For another, the planet would have to sweep out equal areas in equal times.

I keep a copy of the first version on my desk. It makes an excellent little machine for drawing the rims of coffee cups.`,
  },
  {
    id: 'studio',
    title: 'A Notebook in Typst',
    category: 'Code',
    date: '2026-10-25',
    excerpt: 'Setting a title, a rule, and a small mathematical observation in a digital notebook.',
    markdown: `A notebook entry needs a date, a place for a thought, and enough room for the thought to change. Here is my smallest working page, typeset with Typst.

~~~typst
#set text(size: 13pt)
#smallcaps[Notebook / 01]
#line(length: 100%, stroke: 0.6pt)
= Pairing the ends
Write the numbers from one to $n$ in a row.
Below them, write the same row backwards.
Each column now has the same sum.
$ sum_(k=1)^n k = (n(n + 1))/2 $
~~~

## Why the division by two?

The second row is a copy of the first. Adding the columns counts every number twice, so we halve the result. For a row ending at ten, the answer is fifty-five.

I like being able to keep the typesetting instructions next to the observation. When the notation changes, the equation is still just a line of text in the notebook.`,
  },
  {
    id: 'shell',
    title: 'Growth by Turning',
    category: 'Mathematics',
    date: '2026-10-12',
    excerpt: 'What stays the same when a spiral grows?',
    markdown: String.raw`On a piece of tracing paper, draw a spiral. Make a larger copy. Can you turn the second sheet until the two curves lie on top of one another?

For one family of spirals, the answer is yes. In polar coordinates its rule is

$$
r(\theta) = ae^{b\theta}.
$$

Advance the angle by a fixed amount $\alpha$ and the new radius is the old one multiplied by $e^{b\alpha}$. Every quarter turn brings the same proportional gain. A turn of the paper can undo a change in scale.

## A test with a pencil

Draw eight rays from a point at equal angles. Mark a point one centimeter out along the first ray, then a point twenty percent farther out on the next. Keep multiplying the distance by $1.2$ as you go around.

Join the marks with a smooth curve. The center soon becomes too crowded to draw with a blunt pencil. A few turns later the next mark is somewhere off the edge of the table.`,
  },
]

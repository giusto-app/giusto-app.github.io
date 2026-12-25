\version "2.24"
\language "english"
% From violin-music_private: Bach_Violin-Sonata-No.1_4_Presto.ly (Bach-Gesellschaft
% Edition 1879, Band 27.1), without the page layout and shift-box helpers.

\header {
  title = "Violin Sonata No. 1"
  subtitle = "4. Presto"
  composer = "J.S. Bach (1685-1750)"
}

Melody = \relative g'' {
  \clef treble
  \time 3/8
  \key d \minor
  \repeat volta 2 { %begin 1st section
    %{   1 %} 	g16    [ bf    g     d     g      d  ] 
    %{   2 %}	bf16   [ d     bf    g     bf     g  ]
    %{   3 %}	d16    [ g     d-0   bf    d      bf ] 
    %{   4 %} 	g16    [ bf    d-0   g     bf     d  ]
    %{   5 %} 	g16    [ d    (c     bf    a      g )] 
    %{   6 %} 	fs16   [ d     fs    a     d      fs ]
    %{   7 %} 	a16    [ ef   (d     c     bf     a) ] 
    %{   8 %} 	g16    [ d     g     bf    d      g  ]
    %{   9 %} 	bf16   [ g     ef    c     ef     g  ] 
    %{  10 %} 	a16    [ f     d     bf    d      f  ]
    %{  11 %} 	g16    [ ef    c     a     c      ef ] 
    %{  12 %} 	d,16   [ g'   (fs    g     a      c,)] 
    %{  13 %} 	g16    [ c    (bf    c     d      f,)] 
    %{  14 %} 	c16 [ f' (e f g bf,)]
    %{  15 %} 	f16 [ bf (a  bf c  ef, )]
    %{  16 %} 	bf16 [ ef' (d  ef f  af,) ]
    %{  17 %} 	ef16-1 [ bf    ef   g    ef     g   ]  
    %{  18 %} 	c16    [ g     c    ef   c      ef  ]   
    %{  19 %} 	f,16   [ c     f    a    f      a   ]   
    %{  20 %} 	d16-1    [ a     d    f    d      f   ]
    %{  21 %} 	g,16   [ d     g    bf   g      bf  ]   
    %{  22 %} 	ef16   [ bf    ef   g    ef     g   ]
    %{  23 %} 	a,16   [ f     a    c    a      c   ]
    %{  24 %} 	f16    [ c     f    a    f      a   ] 
    %{  25 %} 	bf,16  [(c     d)   bf'  a      bf  ]   
    %{  26 %} 	c,16   [(d     ef)  bf'  a      bf  ]   
    %{  27 %} 	d,16   [(ef    f)   bf   a      bf  ]   
    %{  28 %} 	ef,16  [(f     g)   bf   a      bf  ]   
    %{  29 %} 	a,16   [(c     ef)  g    f      ef  ]    
    %{  30 %} 	d16    [(bf   )ef  (bf  )f'-4     af, ]
    %{  31 %} 	g16    [(a     bf  )d,   c      a'  ]  
    %{  32 %} 	bf,16  [ d    (c    bf   a      g   ]   
    %{  33 %} 	a16)   [ g'   (fs   e    d)     c'  ]   
    %{  34 %} 	bf16   [(a     g )  f'  (e      d ) ]   
    %{  35 %} 	cs16   [ bf'  (a    g    f      e ) ]   
    %{  36 %} 	f16    [(d    )g   (d)   a'     c,  ]   
    %{  37 %} 	bf16   [ a'   (g    f    e      d)  ]   
    %{  38 %} 	e16    [(c)    f-4   (c)   g'     bf, ]
    %{  39 %} 	a16    [ g'(   f    e    d      cs) ]   
    %{  40 %} 	d16    [(bf)   e   (bf)  f'-4     a,  ]
    %{  41 %} 	g16    [f' (   e    d    cs     b ) ]   
    %{  42 %} 	cs16   [(a)    d(   a)   e'     g,  ]   
    %{  43 %} 	f16    [ d'    bf   g    e      c'  ]  
    %{  44 %} 	d,16   [ bf'   g    e    c      a'  ] 
    %{  45 %} 	bf,16  [ g'    e    cs   a      f'  ] 
    %{  46 %} 	g,16   [ f'   (e    d    cs     b)  ]  
    %{  47 %} 	a16    [ d     cs  (e)   d     (f)  ]   
    %{  48 %} 	a,16   [ e'    d   (f)   e     (g)  ]   
    %{  49 %} 	a,16   [ f'    e   (g)   f     (a)  ]   
    %{  50 %} 	bf,16  [ g'    fs  (a)   g     (bf) ]   
    %{  51 %} 	cs,16  [ bf'  (a    g    f     e)   ]   
    %{  52 %} 	f16    [ d     f    a    d     f    ]   
    %{  53 %} 	<< { a16 [ d, a8 cs ] } 
                 \\ 
                   { s8 a8 [ <a, g'>8 ] } >> | 
    %{  54 %} 	<d fs d'>4.  | 
  } %end of repeated section
%% SECOND PART

\repeat volta 2 { %begin repeated section
    %{  55 %}	d16   [ a     d     fs     d     fs  ] 
    %{  56 %}	a16   [ fs    a     d      a     d   ]  
    %{  57 %} 	fs16  [ d     fs    a      fs    a   ]  
    %{  58 %} 	d16   [ a     fs    d      a     fs  ]  
    %{  59 %} 	d16   [(e     fs    g      a     bf  ]  
    %{  60 %} 	c16 ) [ ef    c     a      c     a   ]  
    %{  61 %} 	fs16  [ d     fs    a      d     c   ]  
    %{  62 %} 	bf16  [ d     bf    g      d     bf  ] 
    %{  63 %} 	g16   [(a     bf    c      d     ef  ]  
    %{  64 %} 	f16)  [ gs    f     d      f     d   ]  
    %{  65 %} 	b16   [ g     b     d      g     f   ] 
    %{  66 %} 	ef16  [ c     ef    g      c     d   ]  
    %{  67 %} 	ef16  [ c     gs    f      gs    c   ] 
    %{  68 %} 	d16   [ bf    g     ef     g     bf  ]  
    %{  69 %} 	c16   [ gs    f     d      f     gs  ]  
    %{  70 %} 	g,16  [ c'   (b     c      d)    f,  ]  
    %{  71 %} 	c16   [ f'   (ef    f      g)    bf, ]  
    %{  72 %} 	f16   [ bf   (gs    bf     c)    ef, ]  
    %{  73 %} 	bf16  [ ef'  (d     ef     f)    af, ]  
    %{  74 %} 	ef16  [ af   (g     af     bf)   df, ] 
    %{  75 %} 	af16  [(c     f     af     g     f)  ] 
    %{  76 %} 	b,16  [(d     f     af     g     f)  ]  
    %{  77 %} 	c16   [(e     f     af     g     f)  ] 
    %{  78 %} 	d16   [(f     b     c      d     f,) ]  
    %{  79 %} 	ef16  [(g     c     d      ef    c)  ]  
    %{  80 %}	af'16 [(g     f     ef     d     c)  ]  
    %{  81 %} 	g'16  [ d     ef    c      g     b   ] 
    %{  82 %} 	c,16  [ f    (ef    d      c     bf) ] 
    
    %{  83 %} 	a16   [ c     f     c      f     a   ]
    %{  84 %} 	f16   [ a     c     a      c     ef  ]
    %{  85 %} 	c16   [(ef    a     g      f     ef) ]
    %{  86 %} 	d16   [(c     bf    c      d     e!) ] 
    %{  87 %} 	fs16  [ a     c     a      fs    a   ]
    %{  88 %} 	fs16  [ c     fs    c      a     c   ] 
    %{  89 %} 	a16   [ fs    a     fs     d     c'  ]  
    %{  90 %} 	bf16  [ g     bf    g      e     d'  ]  
    %{  91 %} 	c16   [ a     c     a      fs    ef' ]  
    %{  92 %} 	d16   [ bf    d     bf     g     f'  ]  
    %{  93 %} 	ef16  [ c     ef    c      a     g'  ]  
    %{  94 %} 	fs16  [(d     e     fs     g     a  )]  
    %{  95 %} 	bf16  [ d,    g     bf     c,    ef  ] 
    %{  96 %} 	a16   [ f     d     bf     d     f   ] 
    %{  97 %} 	g16   [ bf,   ef    g      a,    c   ]  
    %{  98 %} 	f16   [ d     bf    g      bf    d   ]   
    %{  99 %} 	ef16  [ g,    c     ef     f,    a   ]   
    %{ 100 %} 	d16   [ bf    g     e!     g     bf  ]  
    %{ 101 %} 	c16   [(a    )bf (  g)     fs    a ] |  
    %{ 102 %} 	d,16  [(e     fs    g      a     bf )]   
    %{ 103 %} 	c16   [(ef   )d  (  g)     fs (  bf) ]   
    %{ 104 %} 	a16   [(g     fs    e      d     c ) ]   
    %{ 105 %} 	bf16  [ ef    d  (  bf)    c (   a)  ]  
    %{ 106 %} 	f16   [ d'    c  (  a)     bf(   g)  ]   
    %{ 107 %} 	ef16  [ c'    bf (  g)     a (   fs) ]   
    %{ 108 %} 	d16   [ bf'   a  (  fs)    g (   ef) ]   
    %{ 109 %} 	c16   [ a'    g  (  e)     fs(   d)  ]  
    %{ 110 %} 	bf16  [ d'(   c     bf     a     g)  ]  
    %{ 111 %} 	ef'16 [(d     c)    bf'(   a     g)  ]   
    %{ 112 %} 	fs16  [(g     a)    d,     ef    c   ]  
    %{ 113 %} 	f,16  [(b     d)    af     g     f   ]   
    %{ 114 %} 	e16   [ g     c     e      g     bf, ]   
    %{ 115 %} 	ef,16 [(a     c)    g      f     ef  ]   
    %{ 116 %} 	d16   [ f     bf    d      f     af, ]
    %{ 117 %} 	g16   [ ef'(  bf    g      ef    d)  ] 
    %{ 118 %} 	c16   [ ef'(  c     bf     a     g   ] 
    %{ 119 %} 	fs16) [ d' (  a     fs     d     c   ] 
    %{ 120 %} 	bf16) [ d' (  bf    a      g     f   ] 
    %{ 121 %} 	e16) [ c      g'    bf,    a     g'  ] 
    %{ 122 %} 	fs16 [ d      a'    c,     bf    a'  ] 
    %{ 123 %} 	g16  [ ef     bf'   d,     c     bf' ] 
    %{ 124 %} 	a16  [ f      c'    ef,    d     c'  ] 
    %{ 125 %} 	bf16 [ g      d'    f,     e     d'  ] 
    %{ 126 %} 	c16  [ a      ef'   g,     fs    ef' ] 
    %{ 127 %} 	d16  [ bf     g'    bf,    a     c   ] 
    %{ 128 %} 	bf16 [ g      fs    a      d,    c   ] 
    %{ 129 %} 	bf16 [ g'     fs (  a)     g (   bf) ] 
    %{ 130 %} 	c,16 [ a'     g  (  bf)    a (   c)  ] 
    %{ 131 %} 	d,16 [ bf'    a  (  c)     bf(   d)  ] 
    %{ 132 %} 	ef,16[ c'     b  (  d)     c (   ef) ] 
    %{ 133 %} 	fs,16[ ef'(   d     c      bf    a)  ] 
    %{ 134 %} 	bf16 [ d      g     bf     g     d  ] 
    %{ 135 %} 	bf16 [ g      d8  <d c' fs>8 ] 
    %{ 136 %} 	<g, d' bf' g' >4. \bar "|." 
  } %end of repeated section
}

\score {
  \new Staff \Melody
  \layout { }
  \midi { }
}

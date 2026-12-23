/-
  The no-show paradox with six alternatives and eight voters.

  Theorem `noShow8`: on a pool of eight potential voters and six alternatives,
  no resolute voting rule is both Condorcet-consistent and immune to the
  no-show paradox. The rule may depend on the identities of the voters.

  Core Lean 4 only. No Mathlib, no `native_decide`, no `sorry`.
-/
namespace NoShow

/-- The six alternatives A, B, C, D, E, F are 0, 1, 2, 3, 4, 5. -/
abbrev Alt := Fin 6

/-- A strict ranking. `rank x` is the position of `x`, with 0 the favorite. -/
structure Ballot where
  rank : Alt → Fin 6
  strict : ∀ x y, rank x = rank y → x = y

/-- Eight named potential voters. `none` means that the voter abstains. -/
abbrev Profile := Fin 8 → Option Ballot

def prefers (o : Option Ballot) (x y : Alt) : Bool :=
  match o with
  | none => false
  | some b => decide (b.rank x < b.rank y)

/-- The number of participating voters who rank `x` above `y`. -/
def support (p : Profile) (x y : Alt) : Nat :=
  [0, 1, 2, 3, 4, 5, 6, 7].countP fun v : Fin 8 => prefers (p v) x y

/-- `x` beats every other alternative head-to-head. -/
def CondorcetWinner (p : Profile) (x : Alt) : Prop :=
  ∀ y, y ≠ x → support p y x < support p x y

instance (p : Profile) (x : Alt) : Decidable (CondorcetWinner p x) := by
  unfold CondorcetWinner; infer_instance

/-- The rule elects the Condorcet winner whenever there is one. -/
def CondorcetExtension (f : Profile → Alt) : Prop :=
  ∀ p x, CondorcetWinner p x → f p = x

/-- If `q` is `p` with voter `v` joining and casting `b`, then `v` does not
    strictly prefer the outcome without them. -/
def Participation (f : Profile → Alt) : Prop :=
  ∀ (p q : Profile) (v : Fin 8) (b : Ballot),
    p v = none → q v = some b → (∀ w, w ≠ v → p w = q w) →
      ¬ b.rank (f p) < b.rank (f q)

/-- C > D > A > B > F > E -/
def ba : Ballot where
  rank := fun | 0 => 2 | 1 => 3 | 2 => 0 | 3 => 1 | 4 => 5 | 5 => 4
  strict := by decide

/-- F > C > D > A > B > E -/
def bb : Ballot where
  rank := fun | 0 => 3 | 1 => 4 | 2 => 1 | 3 => 2 | 4 => 5 | 5 => 0
  strict := by decide

/-- A > B > E > F > C > D -/
def bc : Ballot where
  rank := fun | 0 => 0 | 1 => 1 | 2 => 4 | 3 => 5 | 4 => 2 | 5 => 3
  strict := by decide

/-- B > E > F > C > A > D -/
def bd : Ballot where
  rank := fun | 0 => 4 | 1 => 0 | 2 => 3 | 3 => 5 | 4 => 1 | 5 => 2
  strict := by decide

/-- E > F > C > D > B > A -/
def be : Ballot where
  rank := fun | 0 => 5 | 1 => 4 | 2 => 2 | 3 => 3 | 4 => 0 | 5 => 1
  strict := by decide

/-- D > A > B > C > E > F -/
def bf : Ballot where
  rank := fun | 0 => 1 | 1 => 2 | 2 => 3 | 3 => 0 | 4 => 4 | 5 => 5
  strict := by decide

def p1 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => some bf
def p4 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some bf | 7 => some bf
def p8 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be
def p6 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => none | 7 => some bf
def p10 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => none
def p16 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => none | 5 => none | 6 => some bf | 7 => some bf
def p16i : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => some bc | 4 => some bd | 5 => none | 6 => some bf | 7 => some bf
def p14 : Profile := fun | 0 => some ba | 1 => some ba | 2 => none | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some bf | 7 => some bf
def p17 : Profile := fun | 0 => none | 1 => none | 2 => none | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some bf | 7 => some bf
def p14i : Profile := fun | 0 => some ba | 1 => none | 2 => none | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some bf | 7 => some bf
def p2 : Profile := fun | 0 => some ba | 1 => some ba | 2 => none | 3 => some bc | 4 => none | 5 => none | 6 => some bf | 7 => some bf
def p3 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => none | 4 => none | 5 => none | 6 => some bf | 7 => some bf
def p13 : Profile := fun | 0 => none | 1 => none | 2 => none | 3 => some bc | 4 => none | 5 => none | 6 => some bf | 7 => some bf
def p2i : Profile := fun | 0 => some ba | 1 => none | 2 => none | 3 => some bc | 4 => none | 5 => none | 6 => some bf | 7 => some bf
def p5 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => none | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be
def p11 : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => none | 4 => none | 5 => none | 6 => some be | 7 => some be
def p5i : Profile := fun | 0 => some ba | 1 => some ba | 2 => some bb | 3 => none | 4 => some bd | 5 => none | 6 => some be | 7 => some be
def p15 : Profile := fun | 0 => none | 1 => none | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be
def p8i : Profile := fun | 0 => some ba | 1 => none | 2 => some bb | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be
def p7 : Profile := fun | 0 => none | 1 => none | 2 => some bb | 3 => none | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be
def p9 : Profile := fun | 0 => none | 1 => none | 2 => some bb | 3 => none | 4 => none | 5 => none | 6 => some be | 7 => some be
def p7i : Profile := fun | 0 => none | 1 => none | 2 => some bb | 3 => none | 4 => some bd | 5 => none | 6 => some be | 7 => some be
def p12 : Profile := fun | 0 => none | 1 => none | 2 => none | 3 => some bc | 4 => some bd | 5 => some bd | 6 => some be | 7 => some be

/-- Closes `∀ w, w ≠ v → p w = q w` for two explicit profiles. -/
macro "agree" : tactic => `(tactic|
  (intro w h
   match w with
   | 0 => first | rfl | exact absurd rfl h
   | 1 => first | rfl | exact absurd rfl h
   | 2 => first | rfl | exact absurd rfl h
   | 3 => first | rfl | exact absurd rfl h
   | 4 => first | rfl | exact absurd rfl h
   | 5 => first | rfl | exact absurd rfl h
   | 6 => first | rfl | exact absurd rfl h
   | 7 => first | rfl | exact absurd rfl h))

theorem noShow8 (f : Profile → Alt) (hC : CondorcetExtension f) (hP : Participation f) :
    False := by
  have cp13 : f p13 = 3 := hC p13 _ (by decide)
  have cp3 : f p3 = 2 := hC p3 _ (by decide)
  have cp17 : f p17 = 0 := hC p17 _ (by decide)
  have cp11 : f p11 = 5 := hC p11 _ (by decide)
  have cp9 : f p9 = 4 := hC p9 _ (by decide)
  have cp12 : f p12 = 1 := hC p12 _ (by decide)
  have h1 := hP p13 p2i 0 ba rfl rfl (by agree)
  have cp2i : f p2i = 2 ∨ f p2i = 3 := by
    revert h1 cp13
    generalize f p2i = x0
    generalize f p13 = x1
    revert x0 x1; decide
  have h2 := hP p2i p2 1 ba rfl rfl (by agree)
  have cp2 : f p2 = 2 ∨ f p2 = 3 := by
    revert h2 cp2i
    generalize f p2 = x0
    generalize f p2i = x1
    revert x0 x1; decide
  have h3 := hP p2 p16 2 bb rfl rfl (by agree)
  have h4 := hP p3 p16 3 bc rfl rfl (by agree)
  have cp16 : f p16 = 2 ∨ f p16 = 5 := by
    revert h3 h4 cp2 cp3
    generalize f p16 = x0
    generalize f p2 = x1
    generalize f p3 = x2
    revert x0 x1 x2; decide
  have h5 := hP p17 p14i 0 ba rfl rfl (by agree)
  have cp14i : f p14i = 0 ∨ f p14i = 2 ∨ f p14i = 3 := by
    revert h5 cp17
    generalize f p14i = x0
    generalize f p17 = x1
    revert x0 x1; decide
  have h6 := hP p14i p14 1 ba rfl rfl (by agree)
  have cp14 : f p14 = 0 ∨ f p14 = 2 ∨ f p14 = 3 := by
    revert h6 cp14i
    generalize f p14 = x0
    generalize f p14i = x1
    revert x0 x1; decide
  have h7 := hP p16 p16i 4 bd rfl rfl (by agree)
  have cp16i : f p16i = 1 ∨ f p16i = 2 ∨ f p16i = 4 ∨ f p16i = 5 := by
    revert h7 cp16
    generalize f p16i = x0
    generalize f p16 = x1
    revert x0 x1; decide
  have h8 := hP p16i p4 5 bd rfl rfl (by agree)
  have h9 := hP p14 p4 2 bb rfl rfl (by agree)
  have cp4 : f p4 = 2 ∨ f p4 = 5 := by
    revert h8 h9 cp16i cp14
    generalize f p4 = x0
    generalize f p16i = x1
    generalize f p14 = x2
    revert x0 x1 x2; decide
  have h10 := hP p6 p4 6 bf rfl rfl (by agree)
  have cp6 : f p6 = 2 ∨ f p6 = 4 ∨ f p6 = 5 := by
    revert h10 cp4
    generalize f p6 = x0
    generalize f p4 = x1
    revert x0 x1; decide
  have h11 := hP p11 p5i 4 bd rfl rfl (by agree)
  have cp5i : f p5i = 1 ∨ f p5i = 4 ∨ f p5i = 5 := by
    revert h11 cp11
    generalize f p5i = x0
    generalize f p11 = x1
    revert x0 x1; decide
  have h12 := hP p5i p5 5 bd rfl rfl (by agree)
  have cp5 : f p5 = 1 ∨ f p5 = 4 ∨ f p5 = 5 := by
    revert h12 cp5i
    generalize f p5 = x0
    generalize f p5i = x1
    revert x0 x1; decide
  have h13 := hP p9 p7i 4 bd rfl rfl (by agree)
  have cp7i : f p7i = 1 ∨ f p7i = 4 := by
    revert h13 cp9
    generalize f p7i = x0
    generalize f p9 = x1
    revert x0 x1; decide
  have h14 := hP p7i p7 5 bd rfl rfl (by agree)
  have cp7 : f p7 = 1 ∨ f p7 = 4 := by
    revert h14 cp7i
    generalize f p7 = x0
    generalize f p7i = x1
    revert x0 x1; decide
  have h15 := hP p7 p15 3 bc rfl rfl (by agree)
  have h16 := hP p12 p15 2 bb rfl rfl (by agree)
  have cp15 : f p15 = 0 ∨ f p15 = 1 := by
    revert h15 h16 cp7 cp12
    generalize f p15 = x0
    generalize f p7 = x1
    generalize f p12 = x2
    revert x0 x1 x2; decide
  have h17 := hP p15 p8i 0 ba rfl rfl (by agree)
  have cp8i : f p8i = 0 ∨ f p8i = 1 ∨ f p8i = 2 ∨ f p8i = 3 := by
    revert h17 cp15
    generalize f p8i = x0
    generalize f p15 = x1
    revert x0 x1; decide
  have h18 := hP p5 p8 3 bc rfl rfl (by agree)
  have h19 := hP p8i p8 1 ba rfl rfl (by agree)
  have cp8 : f p8 = 0 ∨ f p8 = 1 := by
    revert h18 h19 cp5 cp8i
    generalize f p8 = x0
    generalize f p5 = x1
    generalize f p8i = x2
    revert x0 x1 x2; decide
  have h20 := hP p10 p8 7 be rfl rfl (by agree)
  have cp10 : f p10 = 0 ∨ f p10 = 1 := by
    revert h20 cp8
    generalize f p10 = x0
    generalize f p8 = x1
    revert x0 x1; decide
  have h21 := hP p6 p1 6 be rfl rfl (by agree)
  have h22 := hP p10 p1 7 bf rfl rfl (by agree)
  have cp1 : False := by
    revert h21 h22 cp6 cp10
    generalize f p1 = x0
    generalize f p6 = x1
    generalize f p10 = x2
    revert x0 x1 x2; decide
  exact cp1

end NoShow

#print axioms NoShow.noShow8

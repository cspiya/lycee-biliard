The views used different outlines for the same pockets.
The simulator's 3D well had straight sides and a rounded back, so its opening could never look like a full circle.
The old hero drew a circle at cloth height next to raised rails and viewed it from a low angle, making it look oval.
The current 2D canvas already scales evenly, and the slide SVGs already preserve their aspect ratio.
Those SVGs drew full circles but used their own centres and radii, separate from the simulator.
All views now use the same centres and radii. The 3D opening sits above the cloth and jaw ends, where they cannot cut across it.
A tilted camera still foreshortens a circular opening. The default 3D camera is steeper, and the overhead view shows the circle face-on.

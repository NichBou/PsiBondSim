
class Atom {
    constructor(nr, x, y) {
        this.nr = nr;
        this.pos = createVector(x, y);
        this.vel = createVector();
    }

    properties() { return propertiesMap[this.nr]; }
    radius() { return this.properties().radius; }
    symbol() { return this.properties().symbol; }
    epsilon() { return this.properties().epsilon; }

    unpairedElectrons(bonds) {
        const bondCount = bonds.filter(x => x.atom1 === this || x.atom2 === this).length;

        return this.properties().maxBondCount - bondCount;
    }

    applyForce(f) {
        this.vel.add(f);
    }

    update() {
        if (this === draggedAtom) {
            this.pos.x = tlMouseX();
            this.pos.y = tlMouseY();
            this.vel.mult(0);
        }

        this.pos.add(this.vel);
        this.vel.mult(0.85);
    }
}


//  --- Constants  ---

// Drawing
const scaleFactor = 8;
const tlFactorX = 300;
const tlFactorY = 300;

// Lennard-Jones potential
const lj_e = 0.1;
const lj_rm = 8;
const lj_rm_1xBonded = 5;

// Bonds
const bondEstablishDistance = 7;
const bondBreakingDistance = 10;

// Atom Properties Map
const propertiesMap = {
    1: {
        name: 'Hydrogen',
        symbol: 'H',
        radius: 1.2,
        maxBondCount: 1
    },
    8: {
        name: 'Oxygen',
        symbol: 'O',
        radius: 1.5,
        maxBondCount: 2
    },
};

// Environment
const temperature = 0.05;

//  ---  Variables  ---

let atoms = [];
let bonds = [];
let draggedAtom = null;


function tlMouseX() {
    return (mouseX - tlFactorX) / scaleFactor;
}

function tlMouseY() {
    return (mouseY - tlFactorY) / scaleFactor;
}

function getBond(bonds, atom1, atom2) {
    return bonds.find(x =>
        (x.atom1 === atom1 && x.atom2 === atom2) ||
        (x.atom1 === atom2 && x.atom2 === atom1)
    );
}

function updateBonds() {
    const newBonds = [];

    for (const bond of bonds) {
        const pos1 = bond.atom1.pos;
        const pos2 = bond.atom2.pos;

        if (dist(pos1.x, pos1.y, pos2.x, pos2.y) > bondBreakingDistance) {
            continue;
        }

        newBonds.push(bond);
    }

    for (let i = 0; i < atoms.length; i++) {
        const atom1 = atoms[i];

        for (let j = i + 1; j < atoms.length; j++) {
            const atom2 = atoms[j];

            if (atom1.unpairedElectrons(newBonds) == 0 || atom2.unpairedElectrons(newBonds) == 0) {
                continue;
            }

            if (getBond(newBonds, atom1, atom2)) {
                continue;
            }

            const pos1 = atom1.pos;
            const pos2 = atom2.pos;

            if (dist(pos1.x, pos1.y, pos2.x, pos2.y) < bondEstablishDistance) {
                newBonds.push({ atom1: atom1, atom2: atom2, order: 1 });
            }
        }
    }

    bonds = newBonds;
}

function applyVanDerWaalsAndBondForces() {
    for (let i = 0; i < atoms.length; i++) {
        const atom1 = atoms[i];

        for (let j = i + 1; j < atoms.length; j++) {
            const atom2 = atoms[j];

            const direction = p5.Vector.sub(atom2.pos, atom1.pos);
            const r = direction.mag();
            direction.normalize();

            let activeRm = lj_rm;
            const bond = getBond(bonds, atom1, atom2);
            if (bond?.order == 1) {
                activeRm = lj_rm_1xBonded;
            }

            const ratio = activeRm / r;
            const term1 = pow(ratio, 12);
            const term2 = pow(ratio, 6);

            const v = min(lj_e * (term1 - 2 * term2), 1);

            const forceVector = p5.Vector.mult(direction, v);

            atom2.applyForce(forceVector);
            atom1.applyForce(p5.Vector.mult(forceVector, -1));
        }
    }
}

function applyTemperature() {
    for (const atom of atoms) {
        atom.applyForce(p5.Vector.random2D().mult(temperature));
    }
}

function updateAtoms() {
    for (const atom of atoms) { atom.update(); }
}

function displayBonds() {
    for (const bond of bonds) {
        const pos1 = bond.atom1.pos;
        const pos2 = bond.atom2.pos;

        line(pos1.x, pos1.y, pos2.x, pos2.y);
    }
}

function displayAtoms() {
    for (const atom of atoms) {
        const x = atom.pos.x;
        const y = atom.pos.y;
        const rad = atom.radius();

        fill(0);
        circle(x, y, rad * 2);

        fill(255);
        textSize(2);
        textAlign(CENTER);
        text(atom.symbol(), x, y + rad / 2);
    }
}

function setup() {
    createCanvas(600, 600);

    frameRate(30);

    for (let i = 0; i < 15; i++) {
        atoms.push(new Atom(random([1, 8]), (random(tlFactorX * 2) - tlFactorX) / scaleFactor, (random(tlFactorY * 2) - tlFactorY) / scaleFactor));
    }
}


function draw() {
    applyVanDerWaalsAndBondForces();
    applyTemperature();
    updateAtoms();
    updateBonds();

    background(240);

    translate(tlFactorX, tlFactorY);
    scale(scaleFactor);

    displayBonds();
    displayAtoms();
}

function mousePressed(event) {
    const mx = tlMouseX();
    const my = tlMouseY();

    for (const atom of atoms) {
        if (dist(mx, my, atom.pos.x, atom.pos.y) <= atom.radius() * 2) {
            draggedAtom = atom;
            return;
        }
    }
}

function mouseReleased(event) {
    draggedAtom = null;
}
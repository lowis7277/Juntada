// Los personajes de Time's Up: elección propia, pensada para una mesa argentina de edades mezcladas.
// Regla (Lowis, 2026-12-22): alguien concreto y que conozca casi cualquiera. Nada genérico ("un guitarrista") ni de nicho. De deportes, solo los súper conocidos (Messi, Maradona).
const FICTION = `
Shrek, Burro, Homero Simpson, Bart Simpson, Marge Simpson, El señor Burns, Bob Esponja, Patricio Estrella, Calamardo, Don Cangrejo, Batman, Robin,
El Guasón, Superman, La Mujer Maravilla, El Hombre Araña, Hulk, Iron Man, Thor, Capitán América, Gatúbela, Wolverine, Deadpool, Aquaman, Harry Potter,
Hermione, Voldemort, Dumbledore, Gandalf, Frodo, Gollum, Darth Vader, Yoda, Chewbacca, Mickey, Minnie, El Pato Donald, Goofy, Pluto, Winnie Pooh,
Simba, Timón y Pumba, Scar, Aladdín, El Genio de la lámpara, Bambi, Dumbo, Elsa, Olaf, Moana, Mulan, Pocahontas, Rapunzel, Ariel la Sirenita,
Cruella de Vil, Maléfica, Peter Pan, Campanita, El Capitán Garfio, Pinocho, Pepe Grillo, Blancanieves, Cenicienta, La Bella Durmiente, La Bestia,
Alicia de las Maravillas, El Sombrerero Loco, Woody, Buzz Lightyear, Nemo, Dory, El Rayo McQueen, Wall-E, Mike Wazowski, Los Minions,
El Gato con Botas, Bugs Bunny, El Pato Lucas, El Coyote, El Correcaminos, Piolín, Silvestre, Speedy González, El Demonio de Tasmania, Tom y Jerry,
Scooby-Doo, Pedro Picapiedra, Garfield, Snoopy, La Pantera Rosa, Popeye, Los Pitufos, El Oso Yogui, Don Gato, El Pájaro Loco, He-Man,
Las Tortugas Ninja, Inspector Gadget, Gokú, Vegeta, Pikachu, Naruto, Sailor Moon, Mario Bros, Luigi, Sonic, Pac-Man, Donkey Kong, Lara Croft, El Chavo,
Quico, Don Ramón, La Chilindrina, El Chapulín Colorado, Doña Florinda, El profesor Jirafales, El señor Barriga, La Bruja del 71,
Manuelita la tortuga, El Zorro, El Eternauta, Gaturro, Drácula, Frankenstein, El Hombre Lobo, La Momia, King Kong, Godzilla,
Chucky, Freddy Krueger, El payaso de It, Merlina, Los Cazafantasmas, E.T., Terminator, Rocky, Rambo, Indiana Jones, James Bond, Jack Sparrow,
Forrest Gump, Mary Poppins, Willy Wonka, El Grinch, Edward Manos de Tijera, Matilda, Barbie, Ken, Tarzán, Robin Hood, Sherlock Holmes, Don Quijote,
Sancho Panza, El Principito, Romeo, Julieta, Hércules, Zeus, Cupido, Pie Grande, El monstruo del lago Ness, Caperucita Roja, El Lobo Feroz,
Los tres chanchitos, El Patito Feo, Hansel y Gretel, Pulgarcito, Ricitos de Oro, Papá Noel, El Ratón Pérez, El Hombre de la Bolsa, El conejo de Pascua,
Los Reyes Magos, Mr. Bean, Doctor House, Peppa Pig, La Vaca Lola, El Sapo Pepe, Barney, Dora la Exploradora, Lisa Simpson, Ned Flanders,
Krusty el payaso, Moe, Fiona, Kung Fu Panda, Gasparín, Los Locos Addams, El señor Miyagi, Karate Kid, Topo Gigio, Los Teletubbies, Elmo,
El Monstruo de las Galletas, La rana René, Alf, Heidi, Betty Boop, Stitch, Annabelle, El Rey Arturo, El mago Merlín, Floricienta,
Pepe Argento, Moni Argento, Ronald McDonald, Los Power Rangers
`;
const REAL = `
Messi, Maradona, El Dibu Martínez, Michael Jordan,
Mike Tyson, Michael Jackson, Freddie Mercury, Madonna, Shakira, Lady Gaga, Bad Bunny, Taylor Swift, Rihanna, John Lennon, Bob Marley,
Mick Jagger, Luis Miguel, Ricky Martin, Daddy Yankee, Britney Spears, Charly García, Luis Alberto Spinetta, Gustavo Cerati,
Fito Páez, Mercedes Sosa, La Mona Jiménez, El Indio Solari, Lali Espósito, Tini,
León Gieco, Abel Pintos, Mirtha Legrand, Susana Giménez, Moria Casán, Marcelo Tinelli, Guillermo Francella,
Ricardo Darín, Diego Capusotto, Piñón Fijo,
Evita, El Che Guevara, El papa Francisco, Charles Chaplin,
Leonardo DiCaprio, Brad Pitt, Jackie Chan, Bruce Lee, Will Smith,
Tom Cruise, Johnny Depp, Jim Carrey, La Roca Johnson, Cantinflas, Walt Disney, Einstein, Isaac Newton, Galileo Galilei, Marie Curie, Charles Darwin,
Stephen Hawking, Leonardo da Vinci, Picasso, Van Gogh, Frida Kahlo, Salvador Dalí, Mozart, Beethoven, Shakespeare, Steve Jobs, Bill Gates, Elon Musk,
Cleopatra, Tutankamón, Julio César, Napoleón, Cristóbal Colón, Juana de Arco, Gandhi, Nelson Mandela,
La reina Isabel, Lady Di, Adán y Eva, Noé, Moisés, Buda, La Sole, Los Beatles, Paul McCartney, Justin Bieber, Eminem, Ed Sheeran, Adele, Billie Eilish,
Enrique Iglesias, Julio Iglesias, Chayanne, Andrés Calamaro, Cacho Castaña, Nicki Nicole, Wanda Nara,
La China Suárez, Darío Barassi, Keanu Reeves, Chuck Norris, Donald Trump,
Barack Obama, Fidel Castro, Mark Zuckerberg, MrBeast
`;
const list = (s: string) => s.trim().split(/,\s*/).map((x) => x.trim()).filter(Boolean);
export const NAMES: string[] = [...list(FICTION), ...list(REAL)];

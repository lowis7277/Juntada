// Los personajes de Time's Up: elección propia, pensada para una mesa argentina de edades mezcladas.
// Regla (Lowis, 2026-12-22): alguien concreto y que conozca casi cualquiera. Nada genérico ("un guitarrista") ni de nicho.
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
Quico, Don Ramón, La Chilindrina, El Chapulín Colorado, Doña Florinda, El profesor Jirafales, El señor Barriga, La Bruja del 71, Mafalda, Patoruzú,
Hijitus, Manuelita la tortuga, El Zorro, El Eternauta, Gaturro, Martín Fierro, Drácula, Frankenstein, El Hombre Lobo, La Momia, King Kong, Godzilla,
Chucky, Freddy Krueger, El payaso de It, Merlina, Los Cazafantasmas, E.T., Terminator, Rocky, Rambo, Indiana Jones, James Bond, Jack Sparrow,
Forrest Gump, Mary Poppins, Willy Wonka, El Grinch, Edward Manos de Tijera, Matilda, Barbie, Ken, Tarzán, Robin Hood, Sherlock Holmes, Don Quijote,
Sancho Panza, El Principito, Romeo, Julieta, Hércules, Zeus, Cupido, Pie Grande, El monstruo del lago Ness, Caperucita Roja, El Lobo Feroz,
Los tres chanchitos, El Patito Feo, Hansel y Gretel, Pulgarcito, Ricitos de Oro, Papá Noel, El Ratón Pérez, El Hombre de la Bolsa, El conejo de Pascua,
Los Reyes Magos, Mr. Bean, Doctor House, Peppa Pig, La Vaca Lola, El Sapo Pepe, Barney, Dora la Exploradora, Lisa Simpson, Ned Flanders,
Krusty el payaso, Moe, Fiona, Kung Fu Panda, Gasparín, Los Locos Addams, El señor Miyagi, Karate Kid, Topo Gigio, Los Teletubbies, Elmo,
El Monstruo de las Galletas, La rana René, Alf, Heidi, Betty Boop, Stitch, Annabelle, El Rey Arturo, El mago Merlín, Betty la fea, Floricienta,
Pepe Argento, Moni Argento, Ronald McDonald, Los Power Rangers
`;
const REAL = `
Messi, Maradona, Pelé, Cristiano Ronaldo, Neymar, Riquelme, El Dibu Martínez, Scaloni, Mbappé, Ronaldinho, Zidane, Manu Ginóbili, Michael Jordan,
Usain Bolt, Rafael Nadal, Roger Federer, Del Potro, Gabriela Sabatini, Lucha Aymar, Fangio, Colapinto, Mike Tyson, Muhammad Ali, Serena Williams,
Michael Jackson, Elvis Presley, Freddie Mercury, Madonna, Shakira, Lady Gaga, Bad Bunny, Taylor Swift, Beyoncé, Rihanna, John Lennon, Bob Marley,
Mick Jagger, Luis Miguel, Ricky Martin, Ricardo Arjona, Karol G, Daddy Yankee, Britney Spears, Charly García, Luis Alberto Spinetta, Gustavo Cerati,
Fito Páez, Mercedes Sosa, Carlos Gardel, Sandro, La Mona Jiménez, El Potro Rodrigo, Gilda, Palito Ortega, El Indio Solari, Lali Espósito, Tini, Duki, Bizarrap,
María Becerra, León Gieco, Los Pimpinela, Abel Pintos, Mirtha Legrand, Susana Giménez, Moria Casán, Marcelo Tinelli, Guillermo Francella,
Ricardo Darín, Alberto Olmedo, Antonio Gasalla, Diego Capusotto, Guido Kaczka, Adrián Suar, Natalia Oreiro, Xuxa, Piñón Fijo, Favaloro,
María Elena Walsh, Jorge Luis Borges, San Martín, Belgrano, Sarmiento, Evita, El Che Guevara, El Gauchito Gil, El papa Francisco, Charles Chaplin,
Marilyn Monroe, Leonardo DiCaprio, Brad Pitt, Angelina Jolie, Arnold Schwarzenegger, Sylvester Stallone, Jackie Chan, Bruce Lee, Will Smith,
Tom Cruise, Johnny Depp, Jim Carrey, La Roca Johnson, Cantinflas, Walt Disney, Einstein, Isaac Newton, Galileo Galilei, Marie Curie, Charles Darwin,
Stephen Hawking, Leonardo da Vinci, Picasso, Van Gogh, Frida Kahlo, Salvador Dalí, Mozart, Beethoven, Shakespeare, Steve Jobs, Bill Gates, Elon Musk,
Neil Armstrong, Cleopatra, Tutankamón, Julio César, Napoleón, Cristóbal Colón, Juana de Arco, Gandhi, Nelson Mandela, Martin Luther King,
La reina Isabel, Lady Di, La Gioconda, Adán y Eva, Noé, Moisés, Buda, Julián Álvarez, Di María, Batistuta, Caniggia, Carlos Tevez, Marcelo Gallardo,
El Kun Agüero, David Beckham, La Sole, Los Beatles, Paul McCartney, Elton John, Justin Bieber, Eminem, Ed Sheeran, Adele, Billie Eilish,
Enrique Iglesias, Julio Iglesias, Chayanne, Andrés Calamaro, Karina la Princesita, Cacho Castaña, Emilia Mernes, Nicki Nicole, Wanda Nara,
La China Suárez, Pampita, Darío Barassi, Santiago del Moro, Lizy Tagliani, Florencia Peña, Luli Pampín, Keanu Reeves, Chuck Norris, Donald Trump,
Barack Obama, Fidel Castro, Mark Zuckerberg, MrBeast
`;
const list = (s: string) => s.trim().split(/,\s*/).map((x) => x.trim()).filter(Boolean);
export const NAMES: string[] = [...list(FICTION), ...list(REAL)];

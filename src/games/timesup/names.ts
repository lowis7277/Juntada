// Los personajes de Time's Up: elección propia, pensada para una mesa argentina de edades mezcladas.
const FICTION = `
Shrek, Burro, Homero Simpson, Bart Simpson, Marge Simpson, El señor Burns, Bob Esponja, Patricio Estrella, Calamardo, Don Cangrejo,
Batman, Robin, El Guasón, Superman, La Mujer Maravilla, El Hombre Araña, Hulk, Iron Man, Thor, Capitán América, Gatúbela, Wolverine, Deadpool, Aquaman, Pantera Negra,
Harry Potter, Hermione, Voldemort, Dumbledore, Hagrid, Gandalf, Frodo, Gollum, Darth Vader, Yoda, Chewbacca, R2-D2, La princesa Leia, Baby Yoda,
Mickey, Minnie, El Pato Donald, Goofy, Pluto, Winnie Pooh, Tigger, Simba, Timón y Pumba, Scar, Aladdín, El Genio de la lámpara, Bambi, Dumbo, Elsa, Olaf, Moana, Mulan, Pocahontas, Rapunzel, Ariel la Sirenita, Úrsula, Cruella de Vil, Maléfica, Peter Pan, Campanita, El Capitán Garfio, Pinocho, Pepe Grillo, Blancanieves, Cenicienta, La Bella Durmiente, La Bestia, Alicia de las Maravillas, El Sombrerero Loco,
Woody, Buzz Lightyear, Nemo, Dory, El Rayo McQueen, Wall-E, Sulley, Mike Wazowski, Los Minions, Gru, Po el Kung Fu Panda, El Gato con Botas, Scrat, El rey Julien,
Bugs Bunny, El Pato Lucas, El Coyote, El Correcaminos, Piolín, Silvestre, Speedy González, El Demonio de Tasmania, Tom y Jerry, Scooby-Doo, Shaggy, Pedro Picapiedra, Garfield, Snoopy, La Pantera Rosa, Popeye, Los Pitufos, Gargamel, El Oso Yogui, Don Gato, El Pájaro Loco, He-Man, Las Tortugas Ninja, Inspector Gadget,
Gokú, Vegeta, Pikachu, Ash Ketchum, Naruto, Sailor Moon, Doraemon, Totoro, Mario Bros, Luigi, La princesa Peach, Bowser, Sonic, Pac-Man, Donkey Kong, Lara Croft, Zelda,
El Chavo, Quico, Don Ramón, La Chilindrina, El Chapulín Colorado, Doña Florinda, El profesor Jirafales, El señor Barriga, La Bruja del 71,
Mafalda, Manolito, Patoruzú, Isidoro Cañones, Larguirucho, Hijitus, Manuelita la tortuga, El Zorro, El sargento García, El Eternauta, Gaturro, Martín Fierro,
Drácula, Frankenstein, El Hombre Lobo, La Momia, King Kong, Godzilla, Chucky, Freddy Krueger, El payaso de It, Merlina, Tío Cosa, Morticia Addams, Casper, Los Cazafantasmas,
E.T., Terminator, Rocky, Rambo, Indiana Jones, James Bond, Jack Sparrow, Forrest Gump, Mary Poppins, Willy Wonka, El Grinch, Edward Manos de Tijera, Matilda, Neo de Matrix, Barbie, Ken, Tarzán, Robin Hood, Sherlock Holmes, Don Quijote, Sancho Panza, El Principito, Romeo, Julieta, Hércules, Medusa, Zeus, Cupido, Poseidón, El Minotauro, Pie Grande, El monstruo del lago Ness,
Caperucita Roja, El Lobo Feroz, Los tres chanchitos, El Patito Feo, Hansel y Gretel, Pulgarcito, Ricitos de Oro, El Flautista de Hamelín, Papá Noel, El Ratón Pérez, El Hombre de la Bolsa, El conejo de Pascua, Los Reyes Magos,
Walter White, Sheldon Cooper, Mr. Bean, Jon Snow, Doctor House, Eleven, MacGyver, Peppa Pig, La Vaca Lola, El Sapo Pepe, Barney, Dora la Exploradora, Bluey
`;
const REAL = `
Messi, Maradona, Pelé, Cristiano Ronaldo, Neymar, Riquelme, El Dibu Martínez, Scaloni, Bilardo, Mbappé, Ronaldinho, Zidane, Manu Ginóbili, Michael Jordan, Usain Bolt, Rafael Nadal, Roger Federer, Del Potro, Gabriela Sabatini, Lucha Aymar, Fangio, Colapinto, Mike Tyson, Muhammad Ali, Serena Williams, Simone Biles,
Michael Jackson, Elvis Presley, Freddie Mercury, Madonna, Shakira, Lady Gaga, Bad Bunny, Taylor Swift, Beyoncé, Rihanna, John Lennon, Bob Marley, Mick Jagger, Luis Miguel, Ricky Martin, Ricardo Arjona, Karol G, Rosalía, Daddy Yankee, Celia Cruz, Britney Spears,
Charly García, Luis Alberto Spinetta, Gustavo Cerati, Fito Páez, Mercedes Sosa, Carlos Gardel, Sandro, La Mona Jiménez, Rodrigo, Gilda, Palito Ortega, Pappo, El Indio Solari, Lali Espósito, Tini, Duki, Bizarrap, Wos, María Becerra, León Gieco, Los Pimpinela, Abel Pintos, El Chaqueño Palavecino, Soledad Pastorutti,
Mirtha Legrand, Susana Giménez, Moria Casán, Marcelo Tinelli, Guillermo Francella, Ricardo Darín, Alberto Olmedo, Jorge Porcel, Tato Bores, Antonio Gasalla, Diego Capusotto, Guido Kaczka, Adrián Suar, Natalia Oreiro, Xuxa, Piñón Fijo, Tita Merello, Niní Marshall, Favaloro, Quino, María Elena Walsh, Jorge Luis Borges, Julio Cortázar,
San Martín, Belgrano, Sarmiento, Evita, El Che Guevara, El Gauchito Gil, La Difunta Correa, El papa Francisco,
Charles Chaplin, Marilyn Monroe, Leonardo DiCaprio, Brad Pitt, Angelina Jolie, Arnold Schwarzenegger, Sylvester Stallone, Jackie Chan, Bruce Lee, Will Smith, Tom Cruise, Johnny Depp, Jim Carrey, Penélope Cruz, La Roca Johnson, Cantinflas, Walt Disney, Steven Spielberg, Alfred Hitchcock, Oprah Winfrey,
Einstein, Isaac Newton, Galileo Galilei, Marie Curie, Charles Darwin, Stephen Hawking, Leonardo da Vinci, Picasso, Van Gogh, Frida Kahlo, Salvador Dalí, Miguel Ángel, Mozart, Beethoven, Shakespeare, Steve Jobs, Bill Gates, Elon Musk, Neil Armstrong,
Cleopatra, Tutankamón, Julio César, Alejandro Magno, Napoleón, Cristóbal Colón, Juana de Arco, Gandhi, Nelson Mandela, Martin Luther King, La reina Isabel, Lady Di, Abraham Lincoln, Gengis Kan, Barbanegra, Sócrates, La Gioconda,
Adán y Eva, Noé, Moisés, Buda
`;
const TYPES = `
Un astronauta, Un bombero, Un mago, Un payaso, Un mozo, Un colectivero, Un taxista, Un árbitro, Un arquero, Un dentista, Un peluquero, Un cirujano, Un plomero, Un cartero, Un kiosquero, Un bañero, Un mimo, Un director de orquesta, Un DJ, Una bailarina de ballet, Un domador de leones, Un pirata, Un vampiro, Un zombi, Un ninja, Un samurái, Un vikingo, Un cowboy, Un cavernícola, Un faraón, Un gladiador, Un gaucho, Un luchador de sumo, Un torero, Un fantasma, Una sirena, Una bruja, Un unicornio, Un dragón, Un robot, Un extraterrestre, Un detective, Un ladrón de bancos, Un paparazzi, Una suegra, Un novio en el altar, Un bebé, Un adolescente, Un influencer, Un profe de gimnasia, Una maestra jardinera, Un político en campaña, Un asador, Un pizzero, Un vendedor de playa, Un turista perdido, Un buzo, Un paracaidista, Un patinador sobre hielo, Un guitarrista de rock, Un espantapájaros, Un hipnotizador, Un equilibrista, Un cura, Un científico loco, Un jardinero, Un pescador, Un barrabrava, Un portero, Un esquiador
`;
const list = (s: string) => s.trim().split(/,\s*/).map((x) => x.trim()).filter(Boolean);
export const NAMES: string[] = [...list(FICTION), ...list(REAL), ...list(TYPES)];

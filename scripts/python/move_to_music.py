import sys 
import os
import shutil

def move_to_music(path, dest_path, year, artist, album, type):

    folder_name = "[{}] {} - {}".format(year, artist, album)
    type = type.upper()
    
    # Rename the folder first
    parent_dir = os.path.dirname(path)
    new_path_temp = os.path.join(parent_dir, folder_name)
    os.rename(path, new_path_temp)

    # Now move it to the destination
    final_path = os.path.join(dest_path, artist, type)
    if not os.path.exists(final_path):
        os.makedirs(final_path)
    
    destination = os.path.join(final_path, folder_name)
    
    # Handle if destination already exists
    if os.path.exists(destination):
        counter = 1
        while os.path.exists("{}_{}".format(destination, counter)):
            counter += 1
        folder_name = "{}_{}".format(folder_name, counter)
        new_path_temp_numbered = os.path.join(parent_dir, folder_name)
        os.rename(new_path_temp, new_path_temp_numbered)
        new_path_temp = new_path_temp_numbered
    
    shutil.move(new_path_temp, final_path)


# path  = "O:/temp/temp_album"
dest_path = "O:/media/Music/all_music"

path = sys.argv[1]
album = sys.argv[2]
artist = sys.argv[3]
year = sys.argv[4]
type = sys.argv[5]

if "," in artist:
    artist = artist.split(",")[0]

# test variables
# album = "Aa"
# artist = "aaa"
# type = "flac"
# year = "2100"

move_to_music(path, dest_path, year, artist, album, type)